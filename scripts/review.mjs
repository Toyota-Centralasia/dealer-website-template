// What TCA's team checks before publishing a dealer's change. Run from this repo, with an account that can push to it:
//
//   node scripts/review.mjs [<preview link | pull request link>]
//
// With a link: the dealer's pull request, its preview, what it changes, and what breaks the dealers' rules, in the pull request or
// on the dealer's main since TCA last published it. Without one: every dealer's open pull requests, and what is on its main unpublished.
import { pathToFileURL } from 'node:url';
import { dealer, dealers, ORG, previewLink, run } from './lib.mjs';

export const TEMPLATE_REPO = `${ORG}/dealer-website-template`;
const PULL = /github\.com\/toyota-centralasia\/dealer-([a-z0-9-]+)\/pull\/(\d+)/i;
const PREVIEW = /^https?:\/\/([a-z0-9-]+?)-tca-dealer-([a-z0-9-]+)\.oasis-9c6\.workers\.dev/i;
const allowed = (path) => /^content\/.+\.md$/.test(path) || ['dealer.yaml', 'release', 'preview'].includes(path);

const gh = (...args) => run('gh', args);
function json(...args) {
  const r = gh(...args);
  if (!r.ok) throw new Error(r.err || `gh ${args.join(' ')} failed`);
  return JSON.parse(r.out || 'null');
}

export const repoOf = (site) => `${ORG}/dealer-${site}`;

// TCA's team can push to this template; dealers can only read it.
export const canPush = () => gh('api', `repos/${TEMPLATE_REPO}`, '--jq', '.permissions.push').out === 'true';

// TCA's managers are the required reviewers of this template's production environment: only they can release the deploy hooks.
let managers;
export function isTca(login) {
  managers ??= json('api', `repos/${TEMPLATE_REPO}/environments/production`).protection_rules
    .filter((r) => r.type === 'required_reviewers').flatMap((r) => r.reviewers.map((x) => x.reviewer.login).filter(Boolean));
  return Boolean(login) && managers.includes(login);
}

export function find(link) {
  const pull = link.match(PULL);
  if (pull) return { site: pull[1].toLowerCase(), number: Number(pull[2]) };
  const preview = link.match(PREVIEW);
  if (!preview) throw new Error('this is neither a dealer\'s preview link nor its pull request link');
  const [alias, site] = [preview[1].toLowerCase(), preview[2].toLowerCase()];
  if (!dealers().includes(site)) throw new Error(`${site} is not a dealer in dealers/`);
  const open = json('pr', 'list', '--repo', repoOf(site), '--state', 'open', '--json', 'number,headRefName');
  const given = `https://${alias}-tca-dealer-${site}.oasis-9c6.workers.dev`;
  // A version's own link starts with its id instead of the branch; with one open pull request it can only be that one.
  const pr = open.find((p) => previewLink(site, p.headRefName) === given) || (/^[0-9a-f]{8}$/.test(alias) && open.length === 1 ? open[0] : null);
  if (!pr) throw new Error(`no open pull request of ${site} has this preview link; it may be published or closed already`);
  return { site, number: pr.number };
}

// Each publish is recorded as a GitHub deployment of the dealer repo; only one made by a TCA manager counts.
export function lastPublished(repo) {
  const list = json('api', `repos/${repo}/deployments?environment=production&per_page=100`);
  return list.find((d) => isTca(d.creator?.login))?.sha || null;
}

function publishedByTca(repo, sha) {
  const pulls = json('api', `repos/${repo}/commits/${sha}/pulls`);
  return pulls.some((p) => p.merge_commit_sha === sha && p.merged_at && isTca(json('api', `repos/${repo}/pulls/${p.number}`).merged_by?.login));
}

// Every commit on main since the last publish must be a pull request that one of TCA's managers merged.
export function mainProblems(repo, since) {
  if (!since) return { problems: [], note: 'LIVE unknown: no publish recorded yet, so main was not checked' };
  const compare = json('api', `repos/${repo}/compare/${since}...main`);
  if (compare.status === 'identical') return { problems: [], note: `LIVE ${since}` };
  if (compare.status !== 'ahead') return { problems: [`MAIN main was rewritten: ${since.slice(0, 7)}, published last, is no longer on it`], note: `LIVE ${since}` };
  const commits = new Map(compare.commits.map((c) => [c.sha, c]));
  const problems = [];
  for (let sha = json('api', `repos/${repo}/commits/main`).sha; sha && sha !== since && commits.has(sha); sha = commits.get(sha).parents[0]?.sha) {
    if (publishedByTca(repo, sha)) continue;
    const c = commits.get(sha);
    const files = json('api', `repos/${repo}/commits/${sha}`).files.map((f) => f.filename).join(', ');
    problems.push(`MAIN ${sha.slice(0, 7)} "${c.commit.message.split('\n')[0]}" by ${c.author?.login || c.commit.author.name}, not published by TCA: ${files}`);
  }
  return { problems: problems.reverse(), note: `LIVE ${since}` };
}

export function inspect(site, number) {
  const repo = repoOf(site);
  const pr = json('pr', 'view', String(number), '--repo', repo, '--json', 'number,title,url,state,author,headRefName,headRefOid,baseRefName,isCrossRepository,files,commits');
  const problems = [];
  if (pr.baseRefName !== 'main') problems.push(`RULE it goes into ${pr.baseRefName}, not main`);
  if (pr.isCrossRepository) problems.push('RULE it comes from a fork');
  for (const f of pr.files.map((x) => x.path).filter((p) => !allowed(p))) problems.push(`RULE it changes ${f}; a dealer changes only content/ and dealer.yaml`);
  const main = mainProblems(repo, lastPublished(repo));
  return { site, repo, pr, problems, main, link: previewLink(site, pr.headRefName), build: lastBuild(repo, site, pr) };
}

// Only a commit that changed preview was built, so the link shows the newest such commit, not always the head.
function lastBuild(repo, site, pr) {
  for (const { oid } of [...pr.commits].reverse()) {
    const conclusion = gh('api', `repos/${repo}/commits/${oid}/check-runs`, '--jq', `.check_runs[] | select(.name == "Workers Builds: tca-dealer-${site}") | .conclusion`).out;
    if (!conclusion) continue;
    const later = oid === pr.headRefOid ? [] : json('api', `repos/${repo}/compare/${oid}...${pr.headRefOid}`).files.map((f) => f.filename).filter((f) => !['release', 'preview'].includes(f));
    return later.length ? `${conclusion}, but older than the latest changes to ${later.join(', ')}` : `${conclusion}, of the latest changes`;
  }
  return 'never built';
}

function report({ site, repo, pr, problems, main, link, build }) {
  const d = dealer(site);
  console.log(`DEALER ${site} "${d.title}" ${d.baseURL}`);
  console.log(`PR #${pr.number} ${pr.state} "${pr.title}" by ${pr.author.login} ${pr.url}`);
  console.log(`HEAD ${pr.headRefOid}`);
  console.log(`PREVIEW ${link} (build: ${build})`);
  console.log(main.note);
  for (const p of [...problems, ...main.problems]) console.log(p);
  if (!problems.length && !main.problems.length) console.log('OK nothing breaks the dealers\' rules');
  const parts = gh('pr', 'diff', String(pr.number), '--repo', repo).out.split(/^(?=diff --git )/m);
  console.log('DIFF');
  console.log(parts.filter((p) => !/^diff --git a\/(release|preview) /.test(p)).join(''));
}

function overview() {
  for (const site of dealers()) {
    try {
      const repo = repoOf(site);
      for (const p of json('pr', 'list', '--repo', repo, '--state', 'open', '--json', 'number,title,url,author,headRefName')) {
        console.log(`OPEN ${site} #${p.number} "${p.title}" by ${p.author.login} ${p.url} ${previewLink(site, p.headRefName)}`);
      }
      const main = mainProblems(repo, lastPublished(repo));
      console.log(`${site} ${main.note}`);
      for (const p of main.problems) console.log(`${site} ${p}`);
    } catch (e) {
      console.log(`ERROR ${site} ${e.message}`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!canPush()) { console.log('NOT TCA this GitHub account can\'t push to the template: reviewing and publishing are TCA\'s'); process.exit(1); }
  const link = process.argv[2];
  try {
    if (!link) overview();
    else { const { site, number } = find(link); report(inspect(site, number)); }
  } catch (e) {
    console.log(`ERROR ${e.message}`);
    process.exit(1);
  }
}
