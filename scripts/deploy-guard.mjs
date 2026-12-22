// Runs on Cloudflare before every live deploy of a dealer's website, as the first part of the Worker's deploy command:
//
//   node .dealer-website-template/scripts/deploy-guard.mjs && npx wrangler deploy --config ...
//
// The deploy goes on only when one of TCA's managers approved the commit being built: publish.mjs records that approval as a GitHub
// deployment of the dealer repo before it starts the build, and a dealer can't make one in a manager's name. Cloudflare builds some
// pushes to main whatever the watch paths say (no changed files, 20 or more commits), so without this a dealer could still go live.
// A dealer repo whose template.lock names an older template has no such file, so its deploy fails too.
import { ORG, run } from './lib.mjs';

const stop = (line) => { console.log(`REFUSED ${line}`); process.exit(1); };
const site = process.env.DEALER;
const token = process.env.DEALERS_GITHUB_TOKEN;
if (!site) stop('the Worker\'s build settings must set DEALER');
if (!token) stop('the Worker\'s build settings must set DEALERS_GITHUB_TOKEN');
const sha = run('git', ['rev-parse', 'HEAD']).out;
if (!/^[0-9a-f]{40}$/.test(sha)) stop('could not read the commit being built');

async function api(path) {
  const res = await fetch(`https://api.github.com/${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'tca-deploy-guard' },
  }).catch((e) => stop(`could not reach GitHub: ${e.message}`));
  if (!res.ok) stop(`GitHub answered ${res.status} for ${path}`);
  return res.json();
}

const env = await api(`repos/${ORG}/dealer-website-template/environments/production`);
const managers = env.protection_rules.filter((r) => r.type === 'required_reviewers').flatMap((r) => r.reviewers.map((x) => x.reviewer.login).filter(Boolean));
const approvals = await api(`repos/${ORG}/dealer-${site}/deployments?sha=${sha}&environment=production&per_page=100`);
const approval = approvals.find((d) => managers.includes(d.creator?.login));
if (!approval) stop(`${sha.slice(0, 7)} of dealer-${site} was never approved by one of TCA's managers; they publish with scripts/publish.mjs`);
console.log(`APPROVED ${sha.slice(0, 7)} by ${approval.creator.login}`);
