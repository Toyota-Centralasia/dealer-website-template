import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { siteRoot, build, hugoArgs, sites, mediaDir } from './lib.mjs';

const root = siteRoot();
const portArg = process.argv.indexOf('--port');
const firstPort = portArg > 0 ? Number(process.argv[portArg + 1]) : 8300;

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function findFile(dir, urlPath) {
  const full = resolve(dir, decodeURIComponent(urlPath.slice(1)));
  if (full !== dir && !full.startsWith(dir + sep)) return null;
  for (const candidate of [full, join(full, 'index.html'), full + '.html']) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

// The nearest 404.html up the path, as Cloudflare does: /ru/x gets /ru/404.html, anything else the default language's.
function find404(dir, urlPath) {
  for (let p = dirname(urlPath); ; p = dirname(p)) {
    const file = findFile(dir, `${p === '/' ? '' : p}/404.html`);
    if (file || p === '/') return file;
  }
}

// Sites named on the command line, or every site.
const named = process.argv.slice(2).filter((a) => /^[a-z]/.test(a));
const unknown = named.find((a) => !sites().includes(a));
if (unknown) { console.log(`ERROR no site called ${unknown}; the sites are ${sites().join(', ')}`); process.exit(1); }

const children = [];
process.on('exit', () => children.forEach((c) => c.kill()));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit());

// One server per site, each on its own port, as each site is served at its own address.
function serve(site, port) {
  // Built on this computer for the preview only, drafts included; the host builds the site itself when it publishes.
  const dir = join(root, 'temp', 'preview', site);
  const id = encodeURIComponent(`${root}#${site}`);
  return new Promise((done) => {
    const server = createServer((req, res) => {
      let status = 200;
      const path = new URL(req.url, 'http://x').pathname;
      // Media not sent yet is shown from this computer; the pages link it as /media/... until the send.
      const unsent = path.startsWith('/media/') ? findFile(mediaDir(site), path.slice('/media'.length)) || findFile(mediaDir('shared'), path.slice('/media'.length)) : null;
      let file = req.method === 'GET' || req.method === 'HEAD' ? unsent || findFile(dir, path) : null;
      if (!file) {
        status = req.method === 'GET' || req.method === 'HEAD' ? 404 : 405;
        file = find404(dir, new URL(req.url, 'http://x').pathname);
      }
      res.writeHead(status, {
        'content-type': file ? types[extname(file).toLowerCase()] || 'application/octet-stream' : 'text/plain',
        'cache-control': 'no-store',
        'x-nib-site': id,
      });
      res.end(req.method === 'HEAD' ? undefined : file ? readFileSync(file) : 'Not found');
    });
    server.once('error', async (e) => {
      if (e.code !== 'EADDRINUSE' || port > firstPort + 40) throw e;
      const other = await fetch(`http://127.0.0.1:${port}/`, { method: 'HEAD' }).catch(() => null);
      if (other?.headers.get('x-nib-site') === id) {
        console.log(`${site.padEnd(14)} already running: http://localhost:${port}/`);
        return done(port);
      }
      done(serve(site, port + 1));
    });
    server.listen(port, '127.0.0.1', () => {
      const failed = build(site, dir, ['--buildDrafts']);
      if (failed) { console.log(`ERROR ${site}: ${failed}`); process.exit(1); }
      children.push(spawn('hugo', [...hugoArgs(site, dir), '--buildDrafts', '--watch', '--quiet'], { stdio: 'ignore', windowsHide: true }));
      console.log(`${site.padEnd(14)} http://localhost:${port}/`);
      done(port);
    });
  });
}

let port = firstPort;
for (const site of named.length ? named : sites()) port = (await serve(site, port)) + 1;
console.log('Rebuilt on every change, drafts included.');
if (!children.length) process.exit(0);
