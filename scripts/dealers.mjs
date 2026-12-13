// Runs at the start of every prompt in the template (its .claude/settings.json does this): clones every dealer's repo into
// local/<site> and keeps it at GitHub's main, in the background, so a design change can be tried on every dealer's content.
//
//   node scripts/dealers.mjs
//
// A dealer repo with unsaved edits here is left alone. Dealers whose repo doesn't exist yet, or that this account can't read,
// are skipped.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dealers, run, template } from './lib.mjs';

export const repoOf = (site) => `Toyota-Centralasia/dealer-${site}`;
export const local = (site) => join(template, 'local', site);

if (process.argv.includes('--update')) {
  for (const site of dealers()) {
    const dir = local(site);
    if (!existsSync(join(dir, '.git'))) {
      run('gh', ['repo', 'clone', repoOf(site), dir, '--', '--quiet'], { timeout: 120000 });
      continue;
    }
    const git = (...args) => run('git', ['-C', dir, ...args]);
    if (git('status', '--porcelain').out || git('branch', '--show-current').out !== 'main') continue;
    git('pull', '--ff-only', '--quiet');
  }
  process.exit(0);
}

spawn(process.execPath, [fileURLToPath(import.meta.url), '--update'], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
const have = dealers().filter((s) => existsSync(join(local(s), '.git')));
console.log(`DEALERS ${have.length ? have.join(', ') : 'none yet'} in local/; bringing every dealer's repo up to date in the background.`);
