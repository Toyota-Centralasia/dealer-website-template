import { git, run, siteRoot, siteDir, sites, defaultBranch, conflicts } from './lib.mjs';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const words = process.argv.slice(2), now = words[0] === '--now';
const message = words.slice(now ? 1 : 0).join(' ').trim();
if (!message) { console.log('ERROR usage: send.mjs [--now] "<one line: what changed>"'); process.exit(1); }

const root = siteRoot();
process.chdir(root);
const main = defaultBranch();

const stop = (line) => { console.log(line); process.exit(1); };
const stopOnConflict = () => { const files = conflicts(); if (files.length) stop(`CONFLICT ${files.join(' ')}`); };

const stopOnFailedCheck = () => {
  const check = run(process.execPath, [join(root, 'scripts', 'check.mjs')], { cwd: root });
  if (!check.ok) stop(`CHECK FAILED\n${check.out}`);
};

stopOnConflict();
stopOnFailedCheck();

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

const repo = git('remote', 'get-url', 'origin').out.match(/github\.com[:/](.+?)(?:\.git)?\/?$/)?.[1];
if (!repo) stop('ERROR origin is not a GitHub repo');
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

const push = git('push', '--quiet', '-u', remote, 'HEAD');
if (!push.ok) stop(`ERROR push failed: ${push.err}`);

const owner = canPush ? repo.split('/')[0] : run('gh', ['api', 'user', '--jq', '.login']).out;
const pr = run('gh', ['pr', 'list', '--repo', repo, '--head', branch, '--state', 'open', '--json', 'url,headRepositoryOwner',
  '-q', `.[] | select(.headRepositoryOwner.login == "${owner}") | .url`]);
let url = pr.ok ? pr.out.split('\n')[0] : '';
if (!url) {
  const created = run('gh', ['pr', 'create', '--repo', repo, '--base', main, '--head', canPush ? branch : `${owner}:${branch}`, '--title', message, '--body', message]);
  if (!created.ok) stop(`ERROR could not open the review: ${created.err}`);
  url = created.out.split('\n').pop();
}

// shortcut: no preview link for a fork's pull request, as Cloudflare's Git connection builds this repo's branches; add one if it builds forks.
console.log(`SENT ${url}`);
if (!canPush || now) process.exit(0);

// Only the sites this branch changes: Cloudflare may build others too, when a push brings in what was published meanwhile.
const changed = sites().filter((s) => git('diff', '--name-only', `origin/${main}...HEAD`, '--', `site/${s}`).out);
// Cloudflare's preview alias rule, checked 2026-11-23: lowercase, other characters to "-", cut to fit one 63-character DNS label.
const waiting = new Map(changed.map((s) => {
  const worker = readFileSync(join(siteDir(s), 'wrangler.jsonc'), 'utf8').match(/"name":\s*"([^"]+)"/)[1];
  const alias = branch.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 62 - worker.length).replace(/-+$/, '');
  return [s, { build: `Workers Builds: ${worker}`, link: `https://${alias}-${worker}.oasis-9c6.workers.dev` }];
}));

// A link is given once Cloudflare has built this commit and the website opens there.
const sha = git('rev-parse', 'HEAD').out, start = Date.now();
const opens = (link) => fetch(link, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);
while (waiting.size) {
  const read = run('gh', ['api', `repos/${repo}/commits/${sha}/check-runs?per_page=100`, '--jq', '.check_runs | map({ name, conclusion })']);
  const builds = read.ok ? JSON.parse(read.out) : [];
  const waited = Date.now() - start;
  for (const [s, { build, link }] of waiting) {
    const found = builds.find((b) => b.name === build);
    let line = '';
    if (found?.conclusion && found.conclusion !== 'success') line = `PREVIEW FAILED ${s}`;
    else if (found?.conclusion && await opens(link)) line = `PREVIEW ${s} ${link}`;
    else if (waited > (found ? 300_000 : 90_000)) line = `PREVIEW NONE ${s}`;
    if (line) { console.log(line); waiting.delete(s); }
  }
  if (waiting.size) await sleep(5000);
}
