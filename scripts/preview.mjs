// The local preview of one dealer's website: this design with the dealer's content, rebuilt on every change in either.
//
//   node scripts/preview.mjs <dealer repo> --site <site>          from the template
//   node .dealer-website-template/scripts/preview.mjs             from a dealer repo
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { prepare } from './build.mjs';
import { run, template } from './lib.mjs';

const argv = process.argv.slice(2);
const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const repo = resolve(argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--site') || '.');
// A dealer repo is named dealer-<site>; its own name is only a default here, the host never reads it.
const site = option('--site') || basename(repo).replace(/^dealer-/, '');
const dir = join(template, '.build', site, 'preview');
// The header .nib's search for open previews reads.
const id = encodeURIComponent(`${repo}#${site}`);

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.mp4': 'video/mp4',
};

// Hugo writes each page as <page>.html (uglyURLs), and the links leave .html out, as Cloudflare serves /about from about.html.
function findFile(urlPath) {
  const full = resolve(dir, decodeURIComponent(urlPath.slice(1)));
  if (full !== dir && !full.startsWith(dir + sep)) return null;
  for (const candidate of [full, join(full, 'index.html'), `${full}.html`]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

// The nearest 404.html up the path, as Cloudflare does: /ru/x gets /ru/404.html, anything else the default language's.
function find404(urlPath) {
  for (let p = dirname(urlPath); ; p = dirname(p)) {
    const file = findFile(`${p === '/' ? '' : p}/404.html`);
    if (file || p === '/') return file;
  }
}

for (let p = 8300; p < 8340; p++) {
  const other = await fetch(`http://127.0.0.1:${p}/`, { method: 'HEAD' }).catch(() => null);
  if (other?.headers.get('x-nib-site') === id) { console.log(`PREVIEW ${site} http://127.0.0.1:${p}/ (already running)`); process.exit(0); }
}

// Hugo watches only the folders it mounted when it started, so media/ is there from the start and the send only empties it.
mkdirSync(join(repo, 'media'), { recursive: true });
let args;
try { ({ args } = prepare(site, repo)); } catch (e) { console.log(`ERROR ${e.message}`); process.exit(1); }
const first = run('hugo', [...args, '--buildDrafts', '--destination', dir, '--cleanDestinationDir']);
if (first.missing) { console.log('ERROR Hugo is not installed'); process.exit(1); }
if (!first.ok) { console.log(`ERROR Hugo could not build ${site}:\n${first.out}\n${first.err}`.trim()); process.exit(1); }

const hugo = spawn('hugo', [...args, '--buildDrafts', '--destination', dir, '--watch', '--quiet'], { stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true });
hugo.on('exit', (code) => process.exit(code ?? 0));
process.on('exit', () => hugo.kill());
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit());

const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  const readable = req.method === 'GET' || req.method === 'HEAD';
  let file = readable ? findFile(path) : null;
  const status = file ? 200 : readable ? 404 : 405;
  if (!file) file = find404(path);
  res.writeHead(status, {
    'content-type': file ? types[extname(file).toLowerCase()] || 'application/octet-stream' : 'text/plain',
    'cache-control': 'no-store',
    'x-nib-site': id,
  });
  res.end(req.method === 'HEAD' ? undefined : file ? readFileSync(file) : 'Not found');
});

server.on('error', (e) => {
  const port = e.port + 1;
  if (e.code !== 'EADDRINUSE') throw e;
  if (port >= 8340) { console.log('ERROR no free port from 8300 to 8339'); process.exit(1); }
  server.listen(port, '127.0.0.1');
});
server.once('listening', () => console.log(`PREVIEW ${site} http://127.0.0.1:${server.address().port}/`));
server.listen(8300, '127.0.0.1');
