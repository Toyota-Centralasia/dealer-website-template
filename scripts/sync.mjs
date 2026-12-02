import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git, run, nibRoot, siteRoot, hasNib, ensureNib, undoNibChanges, defaultBranch, setup, sites } from './lib.mjs';

const site = siteRoot();

if (process.argv.includes('--update')) {
  // Runs in the background. First .nib becomes exactly GitHub's default branch, whatever was done to it.
  if (hasNib()) {
    const nib = (...args) => git('-C', nibRoot, ...args);
    nib('fetch', '--quiet', 'origin');
    const [here, there] = nib('rev-parse', 'HEAD', 'origin/HEAD').out.split('\n');
    if (here !== there) {
      const branch = (nib('rev-parse', '--abbrev-ref', 'origin/HEAD').out || 'origin/main').replace(/^origin\//, '');
      nib('checkout', '--force', '--quiet', '-B', branch, `origin/${branch}`);
      nib('clean', '-fdq');
    }
  }
  // Then GitHub's main comes into the branch being worked on, so the person sees what others published.
  const g = (...args) => git('-C', site, ...args);
  if (!g('fetch', '--quiet', 'origin').ok) process.exit(0);
  if (g('merge-base', '--is-ancestor', 'origin/HEAD', 'HEAD').ok) process.exit(0);
  const main = `origin/${defaultBranch()}`;
  if (g('rev-parse', '--verify', '--quiet', 'MERGE_HEAD').ok) process.exit(0);
  if (g('merge', '--ff-only', '--quiet', main).ok) process.exit(0);
  // Git refuses to start when the merge would touch unsaved edits; a conflict is undone and left for the send.
  if (!g('merge', '--no-edit', '--quiet', main).ok && g('rev-parse', '--verify', '--quiet', 'MERGE_HEAD').ok) g('merge', '--abort');
  process.exit(0);
}

// A new conversation starts from what is live. Sent changes stay on their branch; anything unsent is never moved.
function startFresh() {
  const g = (...args) => git('-C', site, ...args);
  const main = defaultBranch();
  const branch = g('branch', '--show-current').out;
  const status = g('status', '--porcelain');
  // Merges are left out: they are the main this sync brought in.
  const unsent = g('log', '--no-merges', '--oneline', 'HEAD', '--not', '--remotes');
  if (!status.ok || !unsent.ok) return;
  const published = branch && branch !== main && g('config', `branch.${branch}.merge`).ok && !g('rev-parse', '--verify', '--quiet', '@{u}').ok;
  // Saved, not yet sent: the send keeps every change on GitHub, and opens a pull request only for a preview link or when done.
  const saved = () => branch && branch !== main && !published && g('log', '--no-merges', '--oneline', `origin/${main}..HEAD`).out &&
    run('gh', ['pr', 'list', '--head', branch, '--state', 'all', '--json', 'number', '--jq', 'length'], { cwd: site, timeout: 15000 }).out === '0';
  if (status.out || (unsent.out && !published) || g('rev-parse', '--verify', '--quiet', 'MERGE_HEAD').ok || saved()) {
    console.log(`UNSENT changes from an earlier or another open conversation are on this computer (${branch}). Follow "A new conversation" in .nib/AGENTS.md before anything else.`);
    return;
  }
  if (branch !== main && !g('switch', '--quiet', main).ok) return;
  run('git', ['-C', site, 'fetch', '--quiet', 'origin'], { timeout: 15000 });
  g('merge', '--ff-only', '--quiet', `origin/${main}`);
}

let event = {};
if (process.argv.includes('--rules') && !process.stdin.isTTY) try { event = JSON.parse(readFileSync(0, 'utf8')); } catch {}

ensureNib();
if (undoNibChanges()) console.log('NOTE changes to .nib were undone; .nib is read-only in a site.');

if (process.argv.includes('--fresh') || event.source === 'startup') startFresh();
spawn(process.execPath, [fileURLToPath(import.meta.url), '--update'], { detached: true, stdio: 'ignore', windowsHide: true }).unref();

// Claude Code drops hook output over 10,000 characters, so the rules are named, not printed; AGENTS.md imports them.
if (process.argv.includes('--rules')) console.log(`Read these in full now, unless they are already in your context, and follow them: ${['.nib/AGENTS.md', 'AGENTS.md', '.knowledge/README.md'].map((f) => join(site, f)).join(', ')}`);
const rules = join(nibRoot, 'AGENTS.md');
const replies = existsSync(rules) ? readFileSync(rules, 'utf8').match(/^## Replies\r?\n[\s\S]*?(?=^## )/m) : null;
if (replies) console.log(replies[0].trim());
if (!setup().done) console.log('SETUP this site now needs something this computer may not have. Before anything else, run node scripts/doctor.mjs, run the commands it lists yourself, and repeat until it prints OK.');
console.log(`SITES this repo holds ${sites().length} dealer websites with one design: ${sites().join(', ')}. A change of design or pages goes to every one of them; a dealer's own words, photos and contacts only to that dealer: ask which one when it isn't clear. See "One design, every dealer" in AGENTS.md.`);
console.log('OK syncing .nib and the site in the background. Follow AGENTS.md and .nib/AGENTS.md.');
