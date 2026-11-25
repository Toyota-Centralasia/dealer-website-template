// Claude Code user-level hook: gives every session a .nib site's hooks, wherever it was opened.
// A site's own .claude/settings.json loads only when the session starts in the site's folder.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

let event = {};
try { event = JSON.parse(readFileSync(0, 'utf8')); } catch {}
const input = event.tool_input || {};
const same = (a, b) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
const cwd = event.cwd || process.cwd();

// This runs a site's own scripts, so only for the sites set up on this computer (setup adds each one here).
let sites = [];
try { sites = readFileSync(join(homedir(), '.claude', 'nib-sites.txt'), 'utf8').split(/\r?\n/).filter(Boolean).map((s) => resolve(s)); } catch {}

function siteOf(p) {
  for (let dir = resolve(cwd, p); ; dir = dirname(dir)) {
    if (sites.some((s) => same(s, dir))) return dir;
    if (dirname(dir) === dir) return null;
  }
}

const target = input.file_path || input.notebook_path || input.path;
const site = [target, cwd].filter(Boolean).map(siteOf).find(Boolean);
const project = process.env.CLAUDE_PROJECT_DIR;
if (!site || (project && same(resolve(project), site))) process.exit(0);

const node = (script, ...args) => spawnSync(process.execPath, [join(site, 'scripts', script), ...args],
  { cwd: site, input: JSON.stringify(event), encoding: 'utf8', windowsHide: true, env: { ...process.env, CLAUDE_PROJECT_DIR: site } });

const name = event.hook_event_name;
const seen = join(tmpdir(), `nib-${event.session_id || 'session'}-${createHash('sha1').update(site).digest('hex').slice(0, 12)}`);
if (!existsSync(seen) && ['SessionStart', 'UserPromptSubmit', 'PostToolUse'].includes(name)) {
  const r = node('sync.mjs', '--rules');
  writeFileSync(seen, '');
  const context = `This work is in the .nib site ${site}. Its rules follow; obey them for everything you do there.\n${r.stdout}`;
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: name, additionalContext: context } }));
  process.exit(0);
}

const r = name === 'UserPromptSubmit' ? node('sync.mjs')
  : name === 'PreToolUse' && /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(event.tool_name) ? node('guard.mjs')
  : name === 'PostToolUse' && /^(Bash|PowerShell)$/.test(event.tool_name) ? node('guard.mjs')
  : null;
if (!r) process.exit(0);
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
process.exit(r.status === 2 ? 2 : 0);
