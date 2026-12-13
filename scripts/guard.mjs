// Claude Code hook in a dealer repo: refuses an edit outside the dealer's content before it happens, and undoes any change to the
// ghost folders after each command. It helps agents keep to the rules; the build is what enforces them.
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { run } from './lib.mjs';

const repo = resolve(process.cwd());
// Only a dealer repo is guarded; the template's own folder is not.
if (!existsSync(join(repo, 'dealer.yaml'))) process.exit(0);
const OPEN = [/^content\/.+\.md$/, /^dealer\.yaml$/, /^media\//, /^temp\//];
let event = {};
try { event = JSON.parse(readFileSync(0, 'utf8')); } catch {}

if (event.hook_event_name === 'PreToolUse') {
  const target = event.tool_input?.file_path || event.tool_input?.notebook_path;
  if (!target) process.exit(0);
  const rel = relative(repo, resolve(repo, target)).replaceAll('\\', '/');
  if (rel.startsWith('..')) process.exit(0);
  if (!OPEN.some((re) => re.test(rel))) {
    console.error(`Refused: ${rel} is not this dealer's content. A dealer repo changes only its pages (content/*.md), dealer.yaml and media; the design is the same for every dealer and comes from .dealer-website-template.`);
    process.exit(2);
  }
} else {
  let undone = false;
  for (const dir of ['.nib', '.dealer-website-template']) {
    const git = (...args) => run('git', ['-C', resolve(repo, dir), ...args]);
    if (!git('status', '--porcelain').out) continue;
    git('reset', '--hard', '--quiet');
    git('clean', '-fdq', '-e', '.build/');
    undone = true;
  }
  if (undone) { console.error('Undone: something changed .nib or .dealer-website-template. Both are read-only here.'); process.exit(2); }
}
