import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const template = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const MEDIA = 'https://media.toyota-centralasia.com/dealer-websites';
export const ACCOUNT = '9c68200716833fe9a548f581d03c6f02';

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
