import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const NIB = 'https://github.com/ShiftSoftware/.nib';
const site = join(dirname(fileURLToPath(import.meta.url)), '..');
export const nibRoot = join(site, '.nib');
export const siteRoot = () => site;
export const HUGO_MIN = [0, 158];

// The media storage (Cloudflare R2), one folder per dealer, and shared/ for the pictures site.css and site.js use. New media waits in
// media/<site>/ or media/shared/, which Git ignores, until the send uploads it.
export const MEDIA = 'https://media.toyota-centralasia.com/dealer-websites';
export const mediaDir = (name) => join(site, 'media', name);

export function run(cmd, args, opts = {}) {
  // Windows opens a window for every command a background job runs unless it is hidden; a hidden one can't ask for a password.
  const r = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, ...opts });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim(), missing: r.error?.code === 'ENOENT' };
}

export const git = (...args) => run('git', args);

// Each folder in site/ is one dealer's Hugo site, complete in itself.
export const siteDir = (name) => join(site, 'site', name);
export const sites = () => readdirSync(join(site, 'site')).filter((name) => existsSync(join(siteDir(name), 'hugo.toml')));

// The dealers' one design: the same in every site (scripts/mirror.mjs copies it, scripts/check.mjs compares it). Everything else in a
// site is that dealer's own.
export const DESIGN = ['layouts', 'templates', 'static/site.css', 'static/site.js', 'static/fonts', 'static/favicon.ico', 'static/_headers'];

export function walk(dir) {
  if (!existsSync(dir)) return [];
  if (!statSync(dir).isDirectory()) return [dir];
  return readdirSync(dir).filter((e) => !e.startsWith('.')).flatMap((e) => walk(join(dir, e)));
}

// A site's languages, the default one first, as its hugo.toml lists them.
export function languages(name) {
  const toml = readFileSync(join(siteDir(name), 'hugo.toml'), 'utf8');
  const first = toml.match(/^defaultContentLanguage = "([a-z]+)"/m)?.[1];
  const all = [...toml.matchAll(/^\[languages\.([a-z]+)\]/gm)].map((m) => m[1]);
  return [first, ...all.filter((l) => l !== first)];
}

// Hugo locks a site's folder for one build at a time; without the lock the check can run beside the preview.
export const hugoArgs = (name, dest) => ['--source', siteDir(name), '--destination', dest, '--noBuildLock', '--cacheDir', join(site, 'temp', 'hugo-cache', name)];

// Builds one site's pages into dest, as the host does when it publishes. Returns '' when it worked, or what went wrong.
export function build(name, dest, extra = []) {
  const r = run('hugo', [...hugoArgs(name, dest), '--cleanDestinationDir', ...extra]);
  if (r.missing) return 'Hugo is not installed. Run node scripts/doctor.mjs and run what it lists';
  if (r.ok) return '';
  const said = `${r.out}\n${r.err}`.split('\n').filter((l) => /^(error|warn)/i.test(l)).join('\n');
  return `Hugo could not build the pages:\n${said || r.out || r.err}`;
}

// Kept in this clone's .git folder, so it is never sent: what the doctor checked when it last passed here.
export function setup() {
  const file = join(git('-C', site, 'rev-parse', '--absolute-git-dir').out, 'nib-setup');
  const want = createHash('sha1').update(readFileSync(join(site, 'scripts', 'doctor.mjs'))).digest('hex');
  return { file, want, done: existsSync(file) && readFileSync(file, 'utf8') === want };
}

export function ghostscript() {
  for (const name of ['gs', 'gswin64c']) if (!run(name, ['--version']).missing) return name;
  if (process.platform !== 'win32') return null;
  // The Windows installer doesn't add Ghostscript to PATH.
  const base = join(process.env.ProgramFiles || 'C:\\Program Files', 'gs');
  if (!existsSync(base)) return null;
  const exe = readdirSync(base).sort().reverse().map((v) => join(base, v, 'bin', 'gswin64c.exe')).find(existsSync);
  return exe || null;
}

export function defaultBranch() {
  const r = git('-C', site, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD');
  return r.ok ? r.out.replace(/^origin\//, '') : 'main';
}

export function conflicts() {
  const r = git('diff', '--name-only', '--diff-filter=U');
  return r.ok && r.out ? r.out.split('\n') : [];
}

// Without its own .git, git -C .nib would act on the site's repo instead.
export const hasNib = () => existsSync(join(nibRoot, '.git'));

export function ensureNib() {
  if (hasNib()) return;
  rmSync(nibRoot, { recursive: true, force: true });
  git('clone', '--quiet', NIB, nibRoot);
}

export function undoNibChanges() {
  if (!hasNib() || !git('-C', nibRoot, 'status', '--porcelain').out) return false;
  git('-C', nibRoot, 'reset', '--hard', '--quiet');
  git('-C', nibRoot, 'clean', '-fdq');
  return true;
}
