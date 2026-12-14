// Saves a dealer's changes on GitHub, and opens them for review or publishing. Run from the dealer repo.
//
//   node .dealer-website-template/scripts/send.mjs [--preview | --done] "<one line: what changed>"
//
// Without a flag it saves the work on a branch and builds nothing. --preview opens the pull request and waits for Cloudflare's
// preview link. --done opens the pull request ready to publish: merging it publishes the website.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { build } from './build.mjs';
import { dealer, run } from './lib.mjs';

const words = process.argv.slice(2);
const mode = ['--preview', '--done'].find((m) => m === words[0]);
const message = words.slice(mode ? 1 : 0).join(' ').trim();
if (!message) { console.log('ERROR usage: send.mjs [--preview | --done] "<one line: what changed>"'); process.exit(1); }

const root = process.cwd();
if (!existsSync(join(root, 'dealer.yaml'))) { console.log('ERROR run it from the dealer repo\'s folder'); process.exit(1); }
const git = (...args) => run('git', args);
const stop = (line) => { console.log(line); process.exit(1); };
const MAIN = 'main';

const repo = git('remote', 'get-url', 'origin').out.match(/github\.com[:/](.+?)(?:\.git)?\/?$/)?.[1];
if (!repo) stop('ERROR origin is not a GitHub repo');
const site = basename(repo).replace(/^dealer-/, '');
const d = dealer(site);

// Two branches that both wrote release or preview always conflict there; any new value resolves it.
const marker = (f) => f === 'release' || f === 'preview';
const stopOnConflict = () => {
  const files = git('diff', '--name-only', '--diff-filter=U').out.split('\n').filter(Boolean);
  for (const f of files.filter(marker)) { writeFileSync(f, `${Date.now()}\n`); git('add', f); }
  const rest = files.filter((f) => !marker(f));
  if (rest.length) stop(`CONFLICT ${rest.join(' ')}`);
  if (files.length && !git('commit', '--quiet', '--no-edit').ok) stop('ERROR could not finish bringing in the latest version');
};

// The check is the build the host runs, on this computer: pages as data, and every /media/ link in media/.
const stopOnFailedCheck = () => {
  let r;
  try { r = build(site, root); } catch (e) { r = { error: e.message }; }
  if (r.error) stop(`CHECK FAILED\n${r.error}`);
};

stopOnConflict();
stopOnFailedCheck();

const access = run('gh', ['api', `repos/${repo}`, '--jq', '.permissions.push']);
if (access.missing) stop('ERROR GitHub CLI (gh) is not installed; run the setup again.');
if (!access.ok) stop(`ERROR could not read this account's access to ${repo}: ${access.err}`);
// shortcut: dealers get write access to their own repo, so there is no fork flow; add one if read-only people should send.
if (access.out !== 'true') stop('ERROR this account can only read the website; ask the websites\' admin for write access.');

// New media goes to the storage before anything is committed, uploaded by the repo's media Action so no key is on this computer.
const mediaRoot = join(root, 'media');
const unsent = existsSync(mediaRoot) ? readdirSync(mediaRoot, { recursive: true }).map((f) => join(mediaRoot, f)).filter((f) => statSync(f).isFile()) : [];
if (unsent.length) {
  const tag = `media-${Date.now()}`;
  const archive = join('temp', `${tag}.tar.gz`);
  mkdirSync(join(root, 'temp'), { recursive: true });
  // macOS tar otherwise adds a ._ file for each file with extended attributes (downloads have them), which the storage refuses.
  if (!run('tar', ['-czf', archive, 'media'], { env: { ...process.env, COPYFILE_DISABLE: '1' } }).ok) stop('MEDIA FAILED could not pack the files');
  const release = run('gh', ['release', 'create', tag, archive, '--repo', repo, '--draft', '--title', tag, '--notes', 'New media for the storage; the media Action removes this.']);
  rmSync(archive, { force: true });
  if (!release.ok) stop(`MEDIA FAILED ${release.err}`);
  const started = run('gh', ['workflow', 'run', 'media.yml', '--repo', repo, '-f', `tag=${tag}`]);
  if (!started.ok) { run('gh', ['release', 'delete', tag, '--repo', repo, '--yes']); stop(`MEDIA FAILED ${started.err}`); }
  let id = '';
  for (let i = 0; i < 40 && !id; i++) {
    await sleep(3000);
    id = run('gh', ['run', 'list', '--repo', repo, '--workflow', 'media.yml', '--limit', '20', '--json', 'databaseId,displayTitle', '--jq', `.[] | select(.displayTitle == "${tag}") | .databaseId`]).out;
  }
  if (!id) stop('MEDIA FAILED the upload did not start on GitHub; nothing was committed');
  if (!run('gh', ['run', 'watch', id, '--repo', repo, '--exit-status', '--interval', '5']).ok) {
    const used = [...run('gh', ['run', 'view', id, '--repo', repo, '--log-failed']).out.matchAll(/USED (\S+)/g)].map((m) => m[1]);
    stop(used.length ? `MEDIA FAILED a name already used: ${used.join(' ')}` : 'MEDIA FAILED the upload did not finish; nothing was committed');
  }
  const sources = [join(root, 'dealer.yaml'), ...readdirSync(join(root, 'content'), { recursive: true }).map((p) => join(root, 'content', p)).filter((p) => p.endsWith('.md'))];
  for (const f of unsent) {
    const path = relative(mediaRoot, f).split(/[\\/]/).join('/');
    const local = new RegExp(`(?<![\\w./-])/media/${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w.-])`, 'g');
    for (const p of sources) {
      const text = readFileSync(p, 'utf8');
      const linked = text.replace(local, `${d.media}${path}`);
      if (linked !== text) writeFileSync(p, linked);
    }
  }
  rmSync(mediaRoot, { recursive: true, force: true });
  console.log(`MEDIA SENT ${unsent.length}`);
}

let branch = git('branch', '--show-current').out;
if (branch === MAIN) {
  const slug = message.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 4).join('-').slice(0, 24).replace(/-$/, '') || 'changes';
  branch = `edit/${new Date().toISOString().slice(0, 10)}-${slug}`;
  if (!git('switch', '-c', branch).ok) stop(`ERROR could not start ${branch}`);
}

const add = git('add', '-A');
if (!add.ok) stop(`ERROR could not save the changes, nothing was sent; run it again: ${add.err}`);
if (!git('diff', '--cached', '--quiet').ok && !git('commit', '--quiet', '-m', message).ok) stop('ERROR commit failed');

if (!git('fetch', '--quiet', 'origin').ok) stop('OFFLINE could not reach GitHub; your changes are saved on this computer. Try again when online.');
const beforeMerge = git('rev-parse', 'HEAD').out;
for (const ref of [`origin/${branch}`, `origin/${MAIN}`]) {
  if (!git('rev-parse', '--verify', '--quiet', ref).ok) continue;
  git('merge', '--no-edit', '--quiet', ref);
  stopOnConflict();
}
if (git('rev-parse', 'HEAD').out !== beforeMerge) stopOnFailedCheck();

// Cloudflare builds only when release (on main: publish) or preview (on a branch: a preview link) changes. Every send writes
// release once, which builds nothing on a branch, so merging publishes.
const content = ['.', ':!release', ':!preview'];
const lastChange = (path) => git('log', '-1', '--first-parent', '--format=%H', `origin/${MAIN}..HEAD`, '--', path).out;
const changed = Boolean(git('diff', '--name-only', `origin/${MAIN}...HEAD`, '--', ...content).out);
const unreleased = git('diff', '--quiet', `origin/${MAIN}`, 'HEAD', '--', 'release').ok;
// A preview is built again only when the content changed since the last one, so running the send again only waits.
const unpreviewed = () => { const at = lastChange('preview'); return !at || !git('diff', '--quiet', at, 'HEAD', '--', ...content).ok; };
const write = [
  ...(changed && unreleased ? ['release'] : []),
  ...(mode === '--preview' && changed && unpreviewed() ? ['preview'] : []),
];
// preview never reaches main: every branch brings main in, and it would build a preview of each.
const drop = mode === '--done' && existsSync('preview') ? ['preview'] : [];
for (const f of write) writeFileSync(f, `${Date.now()}\n`);
if (write.length && !git('add', ...write).ok) stop('ERROR could not save the changes, nothing was sent; run it again');
if (drop.length && !git('rm', '--quiet', ...drop).ok) stop('ERROR could not save the changes, nothing was sent; run it again');
if ((write.length || drop.length) && !git('commit', '--quiet', '-m', message).ok) stop('ERROR commit failed');

const push = git('push', '--quiet', '-u', 'origin', 'HEAD');
if (!push.ok) stop(`ERROR push failed: ${push.err}`);
if (!mode) { console.log('SAVED'); process.exit(0); }

let url = run('gh', ['pr', 'list', '--repo', repo, '--head', branch, '--state', 'open', '--json', 'url', '-q', '.[0].url']).out;
if (!url) {
  const created = run('gh', ['pr', 'create', '--repo', repo, '--base', MAIN, '--head', branch, '--title', message, '--body', message]);
  if (!created.ok) stop(`ERROR could not open the review: ${created.err}`);
  url = created.out.split('\n').pop();
}
console.log(`SENT ${url}`);
if (mode === '--done' || !changed) process.exit(0);

// The preview is built for the push that wrote preview, so its build is on that commit or a later one.
// Cloudflare's preview alias, checked 2026-11-23: lowercase, other characters to "-", cut to fit one 63-character DNS label.
const worker = `tca-dealer-${site}`;
const alias = branch.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 62 - worker.length).replace(/-+$/, '');
const link = `https://${alias}-${worker}.oasis-9c6.workers.dev`;
const commits = git('rev-list', '--first-parent', `${lastChange('preview') || 'HEAD'}^..HEAD`).out.split('\n');
const opens = () => fetch(link, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);
const result = () => commits.map((sha) => run('gh', ['api', `repos/${repo}/commits/${sha}/check-runs`, '--jq', `.check_runs[] | select(.name == "Workers Builds: ${worker}") | .conclusion`]).out).find(Boolean);
// The builds of every dealer run one after another on the account, so a preview can wait behind others.
for (const end = Date.now() + 8 * 60_000; Date.now() < end; await sleep(10_000)) {
  const r = result();
  if (r && r !== 'success') stop(`PREVIEW FAILED ${site}`);
  if (r && await opens()) { console.log(`PREVIEW ${site} ${link}`); process.exit(0); }
}
console.log(`PREVIEW LATE ${site}`);
