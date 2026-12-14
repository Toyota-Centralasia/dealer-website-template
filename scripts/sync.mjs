// Runs at the start of every prompt in a dealer repo (its .claude/settings.json does this; other agents run it themselves):
//
//   node .dealer-website-template/scripts/sync.mjs [--fresh]
//
// Keeps .nib at GitHub's main and .dealer-website-template at the release the dealer repo names in template.lock, both read-only,
// then brings the dealer repo's latest main into the branch being worked on, in the background. Returns at once.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, setup } from './lib.mjs';

export const NIB = 'https://github.com/ShiftSoftware/.nib';
export const TEMPLATE = 'https://github.com/Toyota-Centralasia/dealer-website-template';

const repo = resolve(process.cwd());
// The template's own folder runs this too when an older session's hooks still name it; there is nothing to sync there.
if (!existsSync(join(repo, 'dealer.yaml'))) process.exit(0);
const git = (dir, ...args) => run('git', ['-C', dir, ...args]);
const lock = () => (existsSync(join(repo, 'template.lock')) ? readFileSync(join(repo, 'template.lock'), 'utf8').trim() : 'main');

// A ghost folder is a clone that nobody edits: any change in it is undone, and it follows its ref on GitHub.
function ghost(dir, url) {
  if (!existsSync(join(dir, '.git'))) {
    rmSync(dir, { recursive: true, force: true });
    run('git', ['clone', '--quiet', url, dir]);
  }
  if (git(dir, 'status', '--porcelain').out) {
    git(dir, 'reset', '--hard', '--quiet');
    git(dir, 'clean', '-fdq');
    return true;
  }
  return false;
}

// The ref a ghost folder follows: a tag stays put, a branch moves with GitHub.
function follow(dir, ref) {
  git(dir, 'fetch', '--quiet', '--tags', '--force', 'origin');
  const target = git(dir, 'rev-parse', '--verify', '--quiet', `origin/${ref}`).ok ? `origin/${ref}` : ref;
  const [here, there] = [git(dir, 'rev-parse', 'HEAD').out, git(dir, 'rev-parse', `${target}^{commit}`).out];
  if (there && here !== there) {
    git(dir, 'checkout', '--force', '--quiet', '--detach', there);
    git(dir, 'clean', '-fdq');
  }
}

if (process.argv.includes('--update')) {
  follow(join(repo, '.nib'), 'main');
  follow(join(repo, '.dealer-website-template'), lock());
  // GitHub's main comes into the branch being worked on, so the person works on what is live.
  if (!git(repo, 'fetch', '--quiet', 'origin').ok) process.exit(0);
  if (git(repo, 'merge-base', '--is-ancestor', 'origin/HEAD', 'HEAD').ok) process.exit(0);
  if (git(repo, 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD').ok) process.exit(0);
  if (git(repo, 'merge', '--ff-only', '--quiet', 'origin/main').ok) process.exit(0);
  // Git refuses to start when the merge would touch unsaved edits; a conflict is undone and left for the send.
  if (!git(repo, 'merge', '--no-edit', '--quiet', 'origin/main').ok && git(repo, 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD').ok) git(repo, 'merge', '--abort');
  process.exit(0);
}

const undone = [ghost(join(repo, '.nib'), NIB), ghost(join(repo, '.dealer-website-template'), TEMPLATE)].some(Boolean);
if (undone) console.log('NOTE changes to .nib or .dealer-website-template were undone; both are read-only here.');
if (!setup(repo).done) console.log('SETUP this website now needs something this computer may not have. Before anything else, run node .dealer-website-template/scripts/doctor.mjs, run the commands it lists yourself, and repeat until it prints OK.');

if (process.argv.includes('--fresh')) {
  const status = git(repo, 'status', '--porcelain').out;
  const unsent = git(repo, 'log', '--no-merges', '--oneline', 'HEAD', '--not', '--remotes').out;
  if (status || unsent) console.log('UNSENT changes from an earlier or another open conversation are on this computer. Follow "A new conversation" in .nib/AGENTS.md before anything else.');
  else if (git(repo, 'switch', '--quiet', 'main').ok) git(repo, 'merge', '--ff-only', '--quiet', 'origin/main');
}

spawn(process.execPath, [fileURLToPath(import.meta.url), '--update'], { cwd: repo, detached: true, stdio: 'ignore', windowsHide: true }).unref();

const rules = ['.nib/AGENTS.md', '.dealer-website-template/dealer/AGENTS.md', 'AGENTS.md'].map((f) => join(repo, f));
console.log(`Read these in full now, unless they are already in your context, and follow them: ${rules.join(', ')}`);
const nib = join(repo, '.nib', 'AGENTS.md');
const replies = existsSync(nib) ? readFileSync(nib, 'utf8').match(/^## Replies\r?\n[\s\S]*?(?=^## )/m) : null;
if (replies) console.log(replies[0].trim());
console.log(`OK syncing .nib, the design (${lock()}) and this dealer's website in the background.`);
