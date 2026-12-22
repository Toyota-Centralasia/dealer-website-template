import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const template = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const MEDIA = 'https://media.toyota-centralasia.com/dealer-websites';
export const ACCOUNT = '9c68200716833fe9a548f581d03c6f02';
export const ORG = 'Toyota-Centralasia';

// Cloudflare's preview alias, checked 2026-11-23: lowercase, other characters to "-", cut to fit one 63-character DNS label.
export function previewLink(site, branch) {
  const worker = `tca-dealer-${site}`;
  const alias = branch.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 62 - worker.length).replace(/-+$/, '');
  return `https://${alias}-${worker}.oasis-9c6.workers.dev`;
}

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, ...opts });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim(), missing: r.error?.code === 'ENOENT' };
}

export const dealers = () => readdirSync(join(template, 'dealers')).filter((f) => f.endsWith('.toml')).map((f) => f.slice(0, -5));

// What the registry says about one dealer. Only the keys the tools need; Hugo reads the file itself.
export function dealer(site) {
  const file = join(template, 'dealers', `${site}.toml`);
  if (!existsSync(file)) throw new Error(`${site} is not a dealer: there is no dealers/${site}.toml in the template`);
  const toml = readFileSync(file, 'utf8');
  const value = (key) => toml.match(new RegExp(`^${key} = "([^"]*)"`, 'm'))?.[1];
  const first = value('defaultContentLanguage');
  const all = [...toml.matchAll(/^\[languages\.([a-z]+)\]/gm)].map((m) => m[1]);
  return {
    site,
    title: value('title'),
    baseURL: value('baseURL'),
    countryId: value('countryId'),
    companyId: value('companyId'),
    media: value('media'),
    languages: [first, ...all.filter((l) => l !== first)],
  };
}

export function walk(dir) {
  if (!existsSync(dir)) return [];
  if (!statSync(dir).isDirectory()) return [dir];
  return readdirSync(dir).filter((e) => !e.startsWith('.')).flatMap((e) => walk(join(dir, e)));
}

// A dealer repo's GitHub name (Toyota-Centralasia/dealer-<site>) and its site, from its origin.
export function origin(repo) {
  const name = run('git', ['-C', repo, 'remote', 'get-url', 'origin']).out.match(/github\.com[:/](.+?)(?:\.git)?\/?$/)?.[1];
  return name ? { repo: name, site: basename(name).replace(/^dealer-/, '') } : null;
}

export function ghostscript() {
  for (const name of ['gs', 'gswin64c']) if (!run(name, ['--version']).missing) return name;
  if (process.platform !== 'win32') return null;
  // The Windows installer doesn't add Ghostscript to PATH.
  const base = join(process.env.ProgramFiles || 'C:\\Program Files', 'gs');
  if (!existsSync(base)) return null;
  return readdirSync(base).sort().reverse().map((v) => join(base, v, 'bin', 'gswin64c.exe')).find(existsSync) || null;
}

// The doctor's last OK on this computer, kept in the dealer repo's .git: a new doctor (a new tool needed) asks for it again.
export function setup(repo) {
  const file = join(run('git', ['-C', repo, 'rev-parse', '--absolute-git-dir']).out || join(repo, '.git'), 'dealer-setup');
  const want = createHash('sha1').update(readFileSync(join(template, 'scripts', 'doctor.mjs'))).digest('hex');
  return { file, want, done: existsSync(file) && readFileSync(file, 'utf8') === want };
}
