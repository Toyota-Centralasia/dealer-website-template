import { git, run, siteRoot, siteDir, sites, defaultBranch, conflicts, MEDIA, mediaDir } from './lib.mjs';
import { join, relative } from 'node:path';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const words = process.argv.slice(2), mode = ['--preview', '--done'].find((m) => m === words[0]);
const message = words.slice(mode ? 1 : 0).join(' ').trim();
if (!message) { console.log('ERROR usage: send.mjs [--preview | --done] "<one line: what changed>"'); process.exit(1); }

const root = siteRoot();
process.chdir(root);
const main = defaultBranch();

const stop = (line) => { console.log(line); process.exit(1); };
// Two branches that both wrote a site's release or preview file always conflict there; any new value resolves it.
const marker = (f) => /^site\/[^/]+\/(release|preview)$/.test(f);
const stopOnConflict = () => {
  const files = conflicts();
  for (const f of files.filter(marker)) { writeFileSync(f, `${Date.now()}\n`); git('add', f); }
  const rest = files.filter((f) => !marker(f));
  if (rest.length) stop(`CONFLICT ${rest.join(' ')}`);
  if (files.length && !git('commit', '--quiet', '--no-edit').ok) stop('ERROR could not finish bringing in the latest version');
};

const stopOnFailedCheck = () => {
  const check = run(process.execPath, [join(root, 'scripts', 'check.mjs')], { cwd: root });
  if (!check.ok) stop(`CHECK FAILED\n${check.out}`);
};

stopOnConflict();
stopOnFailedCheck();

const repo = git('remote', 'get-url', 'origin').out.match(/github\.com[:/](.+?)(?:\.git)?\/?$/)?.[1];
if (!repo) stop('ERROR origin is not a GitHub repo');

// New media goes to the storage before anything is committed, uploaded by the media Action so no key is on this computer.
const mediaRoot = join(root, 'media');
const unsent = existsSync(mediaRoot) ? readdirSync(mediaRoot, { recursive: true }).map((f) => join(mediaRoot, f)).filter((f) => statSync(f).isFile()) : [];
if (unsent.length) {
  if (run('gh', ['api', `repos/${repo}`, '--jq', '.permissions.push']).out !== 'true') stop('MEDIA FAILED no push access');
  const tag = `media-${Date.now()}`;
  const archive = `temp/${tag}.tar.gz`;
  mkdirSync(join(root, 'temp'), { recursive: true });
  // macOS tar otherwise adds a ._ file for each file with extended attributes (downloads have them), which the storage refuses.
  if (!run('tar', ['-czf', archive, 'media'], { cwd: root, env: { ...process.env, COPYFILE_DISABLE: '1' } }).ok) stop('MEDIA FAILED could not pack the files');
  const release = run('gh', ['release', 'create', tag, archive, '--repo', repo, '--draft', '--title', tag, '--notes', 'New media for the storage; the media Action removes this.']);
  rmSync(join(root, archive), { force: true });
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
    const used = [...run('gh', ['run', 'view', id, '--repo', repo, '--log-failed']).out.matchAll(/USED (\S+\/\S+)/g)].map((m) => m[1]);
    stop(used.length ? `MEDIA FAILED a name already used: ${used.join(' ')}` : 'MEDIA FAILED the upload did not finish; nothing was committed');
  }
  for (const f of unsent) {
    const [site, ...path] = relative(mediaRoot, f).split(/[\\/]/);
    const local = new RegExp(`(?<![\\w./-])/media/${path.join('/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w.-])`, 'g');
    const sources = (site === 'shared' ? sites() : [site]).flatMap((s) => readdirSync(siteDir(s), { recursive: true }).map((p) => join(siteDir(s), p))).filter((p) => /\.(html|json|toml|css|js|xml|txt)$/.test(p) && !/[\\/]public[\\/]/.test(p) && statSync(p).isFile());
    for (const p of sources) {
      const text = readFileSync(p, 'utf8');
      const linked = text.replace(local, `${MEDIA}/${site}/${path.join('/')}`);
      if (linked !== text) writeFileSync(p, linked);
    }
    rmSync(f);
  }
  rmSync(mediaRoot, { recursive: true, force: true });
  console.log(`MEDIA SENT ${unsent.length}`);
}

let branch = git('branch', '--show-current').out;
if (branch === main) {
  const slug = message.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 4).join('-').slice(0, 24).replace(/-$/, '') || 'changes';
  branch = `edit/${new Date().toISOString().slice(0, 10)}-${slug}`;
  if (!git('switch', '-c', branch).ok) stop(`ERROR could not start ${branch}`);
}

const add = git('add', '-A');
if (!add.ok) stop(`ERROR could not save the changes, nothing was sent; run it again: ${add.err}`);
if (git('diff', '--cached', '--quiet').ok === false) {
  const commit = git('commit', '--quiet', '-m', message);
  if (!commit.ok) stop(`ERROR commit failed: ${commit.err}`);
}

if (!git('fetch', '--quiet', 'origin').ok) stop('OFFLINE could not reach GitHub; your changes are saved on this computer. Try again when online.');

const access = run('gh', ['api', `repos/${repo}`, '--jq', '.permissions.push']);
if (access.missing) stop('ERROR GitHub CLI (gh) is not installed; run the setup again.');
if (!access.ok) stop(`ERROR could not read this account's access to ${repo}: ${access.err}`);
const canPush = access.out === 'true';

const remote = canPush ? 'origin' : 'fork';
if (!canPush) {
  if (!git('remote', 'get-url', 'fork').ok) {
    const fork = run('gh', ['repo', 'fork', '--remote', '--remote-name', 'fork']);
    if (!fork.ok) stop(`ERROR this account can't send changes to ${repo}; ask the site's admin for access. ${fork.err}`);
  }
  git('fetch', '--quiet', 'fork');
}

const beforeMerge = git('rev-parse', 'HEAD').out;
for (const ref of [`${remote}/${branch}`, `origin/${main}`]) {
  if (!git('rev-parse', '--verify', '--quiet', ref).ok) continue;
  git('merge', '--no-edit', '--quiet', ref);
  stopOnConflict();
}
if (git('rev-parse', 'HEAD').out !== beforeMerge) stopOnFailedCheck();

// Cloudflare builds a site only when one of two files in its folder changes: release publishes it when it reaches main, preview
// builds a branch's preview link. Every send writes release, which builds nothing on a branch, so any merge publishes the site.
const fileOf = (s, name) => `site/${s}/${name}`;
const content = (s) => [`site/${s}`, `:!${fileOf(s, 'release')}`, `:!${fileOf(s, 'preview')}`];
const lastChange = (path) => git('log', '-1', '--first-parent', '--format=%H', `origin/${main}..HEAD`, '--', path).out;
const changed = sites().filter((s) => git('diff', '--name-only', `origin/${main}...HEAD`, '--', ...content(s)).out);
const unreleased = (s) => git('diff', '--quiet', `origin/${main}`, 'HEAD', '--', fileOf(s, 'release')).ok;
// A preview is built again only when the site changed since its last one, so running the send again only waits.
const unpreviewed = (s) => { const at = lastChange(fileOf(s, 'preview')); return !at || !git('diff', '--quiet', at, 'HEAD', '--', ...content(s)).ok; };
const write = [
  ...changed.filter(unreleased).map((s) => fileOf(s, 'release')),
  ...(mode === '--preview' && canPush ? changed.filter(unpreviewed).map((s) => fileOf(s, 'preview')) : []),
];
// preview never reaches main: there every branch would bring it in, and the change would build a preview of each.
const drop = mode === '--done' ? sites().map((s) => fileOf(s, 'preview')).filter((f) => existsSync(f)) : [];
for (const f of write) writeFileSync(f, `${Date.now()}\n`);
if (write.length && !git('add', ...write).ok) stop('ERROR could not save the changes, nothing was sent; run it again');
if (drop.length && !git('rm', '--quiet', ...drop).ok) stop('ERROR could not save the changes, nothing was sent; run it again');
if ((write.length || drop.length) && !git('commit', '--quiet', '-m', message).ok) stop('ERROR commit failed');

const push = git('push', '--quiet', '-u', remote, 'HEAD');
if (!push.ok) stop(`ERROR push failed: ${push.err}`);
if (!mode) { console.log('SAVED'); process.exit(0); }

const owner = canPush ? repo.split('/')[0] : run('gh', ['api', 'user', '--jq', '.login']).out;
const pr = run('gh', ['pr', 'list', '--repo', repo, '--head', branch, '--state', 'open', '--json', 'url,headRepositoryOwner',
  '-q', `.[] | select(.headRepositoryOwner.login == "${owner}") | .url`]);
let url = pr.ok ? pr.out.split('\n')[0] : '';
if (!url) {
  const created = run('gh', ['pr', 'create', '--repo', repo, '--base', main, '--head', canPush ? branch : `${owner}:${branch}`, '--title', message, '--body', message]);
  if (!created.ok) stop(`ERROR could not open the review: ${created.err}`);
  url = created.out.split('\n').pop();
}

console.log(`SENT ${url}`);
// shortcut: no preview link for a fork's pull request, as Cloudflare's Git connection builds this repo's branches; add one if it builds forks.
if (!canPush || mode === '--done') process.exit(0);

// A site's preview is built for the push that wrote its preview file, so its build is on that commit or a later one.
// Its preview alias rule, checked 2026-11-23: lowercase, other characters to "-", cut to fit one 63-character DNS label.
const waiting = new Map(changed.map((s) => {
  const worker = readFileSync(join(siteDir(s), 'wrangler.jsonc'), 'utf8').match(/"name":\s*"([^"]+)"/)[1];
  const alias = branch.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 62 - worker.length).replace(/-+$/, '');
  const since = lastChange(fileOf(s, 'preview')) || git('rev-parse', 'HEAD').out;
  const commits = git('rev-list', '--first-parent', `${since}^..HEAD`).out.split('\n');
  return [s, { build: `Workers Builds: ${worker}`, link: `https://${alias}-${worker}.oasis-9c6.workers.dev`, commits }];
}));

// A link is given once Cloudflare has built it and the website opens there. The builds run one after another.
const end = Date.now() + 8 * 60_000;
const opens = (link) => fetch(link, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);
const builds = (sha) => {
  const read = run('gh', ['api', `repos/${repo}/commits/${sha}/check-runs?per_page=100`, '--jq', '.check_runs | map({ name, conclusion })']);
  return read.ok ? JSON.parse(read.out) : [];
};
while (waiting.size && Date.now() < end) {
  const read = new Map([...new Set([...waiting.values()].flatMap((w) => w.commits))].map((sha) => [sha, builds(sha)]));
  for (const [s, { build, link, commits }] of waiting) {
    const result = commits.flatMap((sha) => read.get(sha)).find((b) => b.name === build)?.conclusion;
    let line = '';
    if (result && result !== 'success') line = `PREVIEW FAILED ${s}`;
    else if (result && await opens(link)) line = `PREVIEW ${s} ${link}`;
    if (line) { console.log(line); waiting.delete(s); }
  }
  if (waiting.size) await sleep(10_000);
}
for (const s of waiting.keys()) console.log(`PREVIEW LATE ${s}`);
