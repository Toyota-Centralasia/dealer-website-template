// Publishes a dealer's change once TCA's team has approved it: merges its pull request and starts the live build. Run from this repo,
// with an account that can push to it:
//
//   node scripts/publish.mjs <preview link | pull request link> --head <sha> [--accept-main]
//   node scripts/publish.mjs --deploy <site> [--accept-main]
//
// --head        the HEAD the review printed for what the person approved, so a change sent after the review is never published unseen.
// --accept-main the person has seen the MAIN lines of the review (commits on the dealer's main that TCA never published) and accepts them.
// --deploy      starts the live build of what is on the dealer's main already: after a build failed, or after a design release.
//
// Pushes to a dealer's main never build on Cloudflare; only the Worker's deploy hook does. Its URL is TCA's secret: it is kept in
// ~/.tca-dealer-websites/deploy-hooks.json, as { "<site>": "<deploy hook URL>" }, and never in a repo.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { dealer, run } from './lib.mjs';
import { canPush, find, inspect, lastPublished, mainProblems, repoOf } from './review.mjs';

const HOOKS = join(homedir(), '.tca-dealer-websites', 'deploy-hooks.json');
const argv = process.argv.slice(2);
const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const acceptMain = argv.includes('--accept-main');
const stop = (...lines) => { console.log(lines.join('\n')); process.exit(1); };
const gh = (...args) => run('gh', args);

function hook(site) {
  const hooks = existsSync(HOOKS) ? JSON.parse(readFileSync(HOOKS, 'utf8')) : {};
  return hooks[site] || stop(`NO HOOK ${site}: ${HOOKS} has no deploy hook for it; the websites' developer gives it`);
}

function refuseOnMain(main) {
  if (main.problems.length && !acceptMain) stop('REFUSED main has commits TCA never published:', ...main.problems);
}

async function deploy(site, sha, description) {
  const repo = repoOf(site);
  const res = await fetch(hook(site), { method: 'POST', signal: AbortSignal.timeout(30_000) }).catch((e) => ({ ok: false, status: e.message }));
  const body = res.ok ? await res.json().catch(() => ({})) : {};
  if (!res.ok || body.success === false) stop(`DEPLOY FAILED ${site} (${res.status}); try again with: node scripts/publish.mjs --deploy ${site}`);
  const record = { ref: sha, environment: 'production', auto_merge: false, required_contexts: [], description: description.slice(0, 140) };
  const recorded = run('gh', ['api', '--method', 'POST', `repos/${repo}/deployments`, '--input', '-'], { input: JSON.stringify(record) });
  if (!recorded.ok) console.log(`NOT RECORDED the live build started, but the next review won't know it: ${recorded.err}`);
  console.log(`PUBLISHED ${site} ${dealer(site).baseURL} (live in a few minutes; build ${body.result?.build_uuid || 'started'})`);
}

if (!canPush()) stop('NOT TCA this GitHub account can\'t push to the template: publishing is TCA\'s');

try {
  const site = option('--deploy');
  if (site) {
    dealer(site);
    hook(site);
    const repo = repoOf(site);
    refuseOnMain(mainProblems(repo, lastPublished(repo)));
    const sha = gh('api', `repos/${repo}/commits/main`, '--jq', '.sha').out || stop(`ERROR could not read ${repo}'s main`);
    await deploy(site, sha, `main at ${sha.slice(0, 7)}`);
    process.exit(0);
  }

  const head = option('--head');
  const link = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--head');
  if (!link || !head) stop('ERROR usage: publish.mjs <preview link | pull request link> --head <sha> [--accept-main]');
  const { site: dealerSite, number } = find(link);
  hook(dealerSite);
  const r = inspect(dealerSite, number);
  const { repo, pr } = r;
  if (pr.state !== 'OPEN') stop(`NOT OPEN #${number} is ${pr.state.toLowerCase()}`);
  if (!pr.headRefOid.startsWith(head)) stop(`CHANGED the dealer sent more after the review; review it again (HEAD ${pr.headRefOid})`);
  if (r.problems.length) stop('REFUSED the dealer must fix this in the pull request first:', ...r.problems);
  refuseOnMain(r.main);

  // preview stays off main: every branch brings main in, and each new value would build a preview of every open branch.
  let sha = pr.headRefOid;
  if (pr.files.some((f) => f.path === 'preview')) {
    const blob = gh('api', `repos/${repo}/contents/preview?ref=${encodeURIComponent(pr.headRefName)}`, '--jq', '.sha').out;
    const removed = gh('api', '--method', 'DELETE', `repos/${repo}/contents/preview`, '-f', 'message=Take the preview file out before publishing',
      '-f', `sha=${blob}`, '-f', `branch=${pr.headRefName}`, '--jq', '.commit.sha');
    if (!removed.ok) stop(`ERROR could not take the preview file out: ${removed.err}`);
    sha = removed.out;
  }
  const merged = gh('pr', 'merge', String(number), '--repo', repo, '--squash', '--match-head-commit', sha);
  if (!merged.ok) stop(`ERROR GitHub refused the merge: ${merged.err}`);
  gh('api', '--method', 'DELETE', `repos/${repo}/git/refs/heads/${pr.headRefName}`);
  const mergeSha = gh('pr', 'view', String(number), '--repo', repo, '--json', 'mergeCommit', '--jq', '.mergeCommit.oid').out;
  await deploy(dealerSite, mergeSha, `#${number} ${pr.title}`);
} catch (e) {
  stop(`ERROR ${e.message}`);
}
