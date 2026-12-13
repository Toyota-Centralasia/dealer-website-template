// Runs at the start of every prompt in the template (its .claude/settings.json does this): keeps a ghost copy of every dealer's repo
// in local/<site> at GitHub's main, in the background, so a design change can be previewed on every dealer's content, and .nib at its main.
//
//   node scripts/dealers.mjs           every prompt
//   node scripts/dealers.mjs --guard   Claude Code's hook around edits and commands: refuses or undoes any change in local/ and .nib
//
// local/<site> is for the preview only, and .nib is read-only: any change there is undone. A dealer's content is changed in its own repo.
// Dealers whose repo doesn't exist yet, or that this account can't read, are skipped.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dealers, run, template } from './lib.mjs';

export const repoOf = (site) => `Toyota-Centralasia/dealer-${site}`;
export const local = (site) => join(template, 'local', site);
const NIB = join(template, '.nib');
const RULE = 'local/ holds read-only copies of the dealer repos, for the preview only, and .nib is read-only. Change a dealer\'s content in its own repo, dealer-<site>, never in local/.';

const git = (dir, ...args) => run('git', ['-C', dir, ...args]);
const cloned = () => dealers().filter((s) => existsSync(join(local(s), '.git')));
const ghosts = () => [...cloned().map(local), ...(existsSync(join(NIB, '.git')) ? [NIB] : [])];

// Undoes every change in a ghost copy, its ignored files and folders included; true when there was something to undo.
function undo(dir) {
  if (!git(dir, 'status', '--porcelain', '--ignored').out) return false;
  git(dir, 'reset', '--hard', '--quiet');
  git(dir, 'clean', '-ffdxq');
  return true;
}

if (process.argv.includes('--guard')) {
  let event = {};
  try { event = JSON.parse(readFileSync(0, 'utf8')); } catch {}
  if (event.hook_event_name === 'PreToolUse') {
    const target = event.tool_input?.file_path || event.tool_input?.notebook_path;
    const rel = target ? relative(template, resolve(template, target)).replaceAll('\\', '/') : '';
    if (rel.startsWith('local/') || rel.startsWith('.nib/')) { console.error(`Refused: ${RULE}`); process.exit(2); }
    process.exit(0);
  }
  if (ghosts().map(undo).some(Boolean)) { console.error(`Undone: something changed local/ or .nib. ${RULE}`); process.exit(2); }
  process.exit(0);
}

if (process.argv.includes('--update')) {
  if (!existsSync(join(NIB, '.git'))) run('git', ['clone', '--quiet', 'https://github.com/ShiftSoftware/.nib', NIB], { timeout: 120000 });
  else if (git(NIB, 'fetch', '--quiet', 'origin').ok) {
    git(NIB, 'checkout', '--force', '--quiet', '--detach', 'origin/main');
    git(NIB, 'clean', '-ffdxq');
  }
  for (const site of dealers()) {
    const dir = local(site);
    if (!existsSync(join(dir, '.git'))) {
      run('gh', ['repo', 'clone', repoOf(site), dir, '--', '--quiet'], { timeout: 120000 });
      continue;
    }
    if (!git(dir, 'fetch', '--quiet', 'origin').ok) continue;
    git(dir, 'checkout', '--force', '--quiet', '-B', 'main', 'origin/main');
    git(dir, 'clean', '-ffdxq');
  }
  process.exit(0);
}

const undone = ghosts().filter(undo).map((d) => relative(template, d).replaceAll('\\', '/'));
if (undone.length) console.log(`NOTE changes in ${undone.join(', ')} were undone. ${RULE}`);
spawn(process.execPath, [fileURLToPath(import.meta.url), '--update'], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
const have = cloned();
console.log(`DEALERS ${have.length ? have.join(', ') : 'none yet'} in local/, read-only, for the preview; bringing them up to date in the background.`);
