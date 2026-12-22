// Publishes a dealer's change once TCA has approved it: merges its pull request and starts the live build. Run from this repo, by
// one of TCA's managers (the required reviewers of the production environment):
//
//   node scripts/publish.mjs <preview link | pull request link> --head <sha> [--accept-main]
//   node scripts/publish.mjs --deploy <site> [--accept-main]
//
// --head        the HEAD the review printed for what the person approved, so a change sent after the review is never published unseen.
// --accept-main the person has seen the MAIN lines of the review (commits on the dealer's main that TCA never published) and accepts them.
// --deploy      starts the live build of what is on the dealer's main already: after a build failed, or after a design release.
//
// Pushes to a dealer's main never build on Cloudflare; only the Worker's deploy hook does. The hooks are secrets of this repo's
// production environment, used by .github/workflows/deploy.yml, which waits for a manager's approval; this approves it. The approval of the
// commit is recorded first, as a GitHub deployment, because the Worker's deploy guard (scripts/deploy-guard.mjs) deploys nothing else.
import { setTimeout as sleep } from 'node:timers/promises';
import { dealer, run } from './lib.mjs';
import { find, inspect, isTca, lastPublished, mainProblems, repoOf, TEMPLATE_REPO } from './review.mjs';

const argv = process.argv.slice(2);
const option = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const acceptMain = argv.includes('--accept-main');
const stop = (...lines) => { console.log(lines.join('\n')); process.exit(1); };
const gh = (...args) => run('gh', args);

function refuseOnMain(main) {
  if (main.problems.length && !acceptMain) stop('REFUSED main has commits TCA never published:', ...main.problems);
}

// The approval comes first: the Worker's deploy guard lets a build go live only for a commit a manager recorded this way.
function approve(site, sha, description) {
  const record = { ref: sha, environment: 'production', auto_merge: false, required_contexts: [], description: description.slice(0, 140) };
  const made = run('gh', ['api', '--method', 'POST', `repos/${repoOf(site)}/deployments`, '--input', '-', '--jq', '.id'], { input: JSON.stringify(record) });
  if (!made.ok || !made.out) stop(`ERROR could not record the approval of ${site}, so its build would be refused: ${made.err}`);
  return (state) => gh('api', '--method', 'POST', `repos/${repoOf(site)}/deployments/${made.out}/statuses`, '-f', `state=${state}`);
}

async function deploy(site, sha, description) {
  const status = approve(site, sha, description);
  const failed = (why) => { status('failure'); stop(`DEPLOY FAILED ${site}: ${why}; try again with: node scripts/publish.mjs --deploy ${site}`); };
  status('in_progress');
  const id = `${site}-${Date.now()}`;
  const started = gh('workflow', 'run', 'deploy.yml', '--repo', TEMPLATE_REPO, '--ref', 'main', '-f', `site=${site}`, '-f', `id=${id}`);
  if (!started.ok) failed(started.err);
  let runId = '';
  for (let i = 0; i < 40 && !runId; i++) {
    await sleep(3000);
    runId = gh('run', 'list', '--repo', TEMPLATE_REPO, '--workflow', 'deploy.yml', '--limit', '20', '--json', 'databaseId,displayTitle', '--jq', `.[] | select(.displayTitle == "${id}") | .databaseId`).out;
  }
  if (!runId) failed('the deploy workflow did not start on GitHub');
  const env = gh('api', `repos/${TEMPLATE_REPO}/environments/production`, '--jq', '.id').out;
  for (let i = 0; i < 40; i++) {
    const waiting = gh('api', `repos/${TEMPLATE_REPO}/actions/runs/${runId}/pending_deployments`, '--jq', 'length').out;
    if (waiting && waiting !== '0') {
      const approved = gh('api', '--method', 'POST', `repos/${TEMPLATE_REPO}/actions/runs/${runId}/pending_deployments`,
        '-F', `environment_ids[]=${env}`, '-f', 'state=approved', '-f', `comment=Publish ${site}: ${description}`.slice(0, 200));
      if (!approved.ok) failed(`GitHub refused the approval: ${approved.err}`);
      break;
    }
    if (gh('run', 'view', runId, '--repo', TEMPLATE_REPO, '--json', 'status', '--jq', '.status').out === 'completed') break;
    await sleep(3000);
  }
  if (!gh('run', 'watch', runId, '--repo', TEMPLATE_REPO, '--exit-status', '--interval', '5').ok) {
    const log = gh('run', 'view', runId, '--repo', TEMPLATE_REPO, '--log-failed').out;
    failed(log.match(/(NO HOOK|UNKNOWN|DEPLOY FAILED)[^\n]*/)?.[0] || 'the deploy workflow failed');
  }
  // Every live build writes the commit it built into build.txt; the Worker's own address skips the domain's cache.
  const live = `https://tca-dealer-${site}.oasis-9c6.workers.dev/build.txt`;
  for (const end = Date.now() + 10 * 60_000; Date.now() < end; await sleep(10_000)) {
    const built = await fetch(live, { cache: 'no-store', signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.text() : ''), () => '');
    if (built.trim() === sha) {
      status('success');
      console.log(`PUBLISHED ${site} ${dealer(site).baseURL}`);
      return;
    }
  }
  stop(`NOT LIVE YET ${site}: Cloudflare has not deployed ${sha.slice(0, 7)} after 10 minutes; look at the Worker's builds in Cloudflare`);
}

const me = gh('api', 'user', '--jq', '.login').out;
try {
  if (!isTca(me)) stop(`NOT A MANAGER ${me || 'this account'} is not a required reviewer of the template's production environment: only TCA's managers publish`);

  const site = option('--deploy');
  if (site) {
    dealer(site);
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
  const r = inspect(dealerSite, number);
  const { repo, pr } = r;
  if (pr.state !== 'OPEN') stop(`NOT OPEN #${number} is ${pr.state.toLowerCase()}`);
  // A head that only took the preview file out (an earlier publish that stopped half-way) is still what was reviewed.
  const since = pr.headRefOid.startsWith(head) ? [] : gh('api', `repos/${repo}/compare/${head}...${pr.headRefOid}`, '--jq', '.files[].filename').out.split('\n').filter((f) => f && f !== 'preview');
  if (since.length) stop(`CHANGED the dealer sent more after the review; review it again (HEAD ${pr.headRefOid})`);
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
  // GitHub refuses a merge until it has checked the newest commit.
  for (let i = 0; i < 20; i++) {
    if (gh('pr', 'view', String(number), '--repo', repo, '--json', 'mergeable', '--jq', '.mergeable').out === 'MERGEABLE') break;
    await sleep(3000);
  }
  const merged = gh('pr', 'merge', String(number), '--repo', repo, '--squash', '--match-head-commit', sha);
  if (!merged.ok) stop(`ERROR GitHub refused the merge: ${merged.err}`);
  gh('api', '--method', 'DELETE', `repos/${repo}/git/refs/heads/${pr.headRefName}`);
  const mergeSha = gh('pr', 'view', String(number), '--repo', repo, '--json', 'mergeCommit', '--jq', '.mergeCommit.oid').out;
  await deploy(dealerSite, mergeSha, `#${number} ${pr.title}`);
} catch (e) {
  stop(`ERROR ${e.message}`);
}
