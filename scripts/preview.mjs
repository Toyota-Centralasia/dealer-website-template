// The local preview of one dealer's website: this design with the dealer's content, rebuilt on every change in either.
//
//   node scripts/preview.mjs <dealer repo> --site <site> [--html]          from the template
//   node .dealer-website-template/scripts/preview.mjs [--html]             from a dealer repo
import { spawn } from 'node:child_process';
import { basename, join, resolve } from 'node:path';
import { prepare } from './build.mjs';
import { template } from './lib.mjs';

const argv = process.argv.slice(2);
const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const repo = resolve(argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--site') || '.');
// A dealer repo is named dealer-<site>; its own name is only a default here, the host never reads it.
const site = option('--site') || basename(repo).replace(/^dealer-/, '');
const { args } = prepare(site, repo, { html: argv.includes('--html') });

async function free(port) {
  for (; port < 8340; port++) {
    try { await fetch(`http://127.0.0.1:${port}`, { method: 'HEAD' }); } catch { return port; }
  }
  throw new Error('no free port from 8300 to 8340');
}
const port = await free(8300);
const hugo = spawn('hugo', ['server', ...args, '--port', String(port), '--bind', '127.0.0.1', '--buildDrafts', '--disableFastRender', '--destination', join(template, '.build', site, 'preview')], { stdio: ['ignore', 'pipe', 'inherit'] });
let shown = false;
hugo.stdout.on('data', (chunk) => {
  if (!shown && /Web Server is available/.test(chunk)) { shown = true; console.log(`PREVIEW ${site} http://127.0.0.1:${port}/`); }
});
hugo.on('exit', (code) => process.exit(code ?? 0));
