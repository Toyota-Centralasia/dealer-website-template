// Checks that this computer has everything a dealer's website needs, and says how to install what is missing. Run from the
// dealer repo:
//
//   node .dealer-website-template/scripts/doctor.mjs
//
// It prints OK when nothing is missing, and the sync stops asking for it until this file changes (a new tool is needed).
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ghostscript, origin, run, setup } from './lib.mjs';

const HUGO_MIN = [0, 158];
const repo = process.cwd();
const os = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'macos' : 'linux';
const install = {
  git: { windows: 'winget install -e --id Git.Git', macos: 'brew install git', linux: 'sudo apt install git' },
  gh: { windows: 'winget install -e --id GitHub.cli', macos: 'brew install gh', linux: 'sudo apt install gh' },
  node: { windows: 'winget install -e --id OpenJS.NodeJS.LTS', macos: 'brew install node', linux: 'sudo apt install nodejs' },
  ffmpeg: { windows: 'winget install -e --id Gyan.FFmpeg', macos: 'brew install ffmpeg', linux: 'sudo apt install ffmpeg' },
  ghostscript: { windows: 'winget install -e --id ArtifexSoftware.GhostScript', macos: 'brew install ghostscript', linux: 'sudo apt install ghostscript' },
  hugo: { windows: 'winget install -e --id Hugo.Hugo.Extended (winget upgrade if it is too old)', macos: 'brew install hugo (brew upgrade hugo if it is too old)', linux: 'sudo snap install hugo' },
};

if (!existsSync(join(repo, 'dealer.yaml'))) { console.log('ERROR run it from the dealer repo\'s folder'); process.exit(1); }
const problems = [];
const need = (ok, what, fix) => { if (!ok) problems.push(`${what}  ->  ${fix}`); };

need(Number(process.versions.node.split('.')[0]) >= 22, `Node.js 22 or newer (this is ${process.versions.node})`, install.node[os]);
need(run('git', ['--version']).ok, 'Git', install.git[os]);

const gh = run('gh', ['--version']);
need(gh.ok, 'GitHub CLI', install.gh[os]);
const signedIn = gh.ok && run('gh', ['auth', 'status']).ok;
if (gh.ok) need(signedIn, 'GitHub sign-in', 'gh auth login --hostname github.com --git-protocol https --web, then gh auth setup-git');
const name = run('git', ['config', '--global', 'user.name']).out;
const email = run('git', ['config', '--global', 'user.email']).out;
need(name && email, 'Git name and email', 'set them from gh api user: the name (or login) and <id>+<login>@users.noreply.github.com');
const here = origin(repo);
if (signedIn && here) {
  need(run('gh', ['api', `repos/${here.repo}`, '--jq', '.permissions.push']).out === 'true', 'Write access to this website', 'ask the websites\' admin to give this GitHub account write access to the repo');
}

const encoders = run('ffmpeg', ['-hide_banner', '-encoders']);
need(encoders.ok, 'ffmpeg', install.ffmpeg[os]);
if (encoders.ok) {
  need(/libsvtav1|libaom-av1/.test(encoders.out), 'ffmpeg with an AV1 encoder (photos)', `a full ffmpeg build: ${install.ffmpeg[os]}`);
  need(/libwebp\b/.test(encoders.out), 'ffmpeg with WebP (transparent images)', `a full ffmpeg build: ${install.ffmpeg[os]}`);
  need(/libx264\b/.test(encoders.out), 'ffmpeg with H.264 (video)', `a full ffmpeg build: ${install.ffmpeg[os]}`);
}
need(run('ffprobe', ['-version']).ok, 'ffprobe (comes with ffmpeg)', install.ffmpeg[os]);
need(ghostscript(), 'Ghostscript (PDFs)', install.ghostscript[os]);

const hugo = run('hugo', ['version']).out.match(/v(\d+)\.(\d+)/);
need(hugo && (+hugo[1] > HUGO_MIN[0] || +hugo[2] >= HUGO_MIN[1]), `Hugo ${HUGO_MIN.join('.')} or newer${hugo ? ` (this is ${hugo[1]}.${hugo[2]})` : ''}`, install.hugo[os]);

for (const [dir, url] of [['.nib', 'https://github.com/ShiftSoftware/.nib'], ['.dealer-website-template', 'https://github.com/Toyota-Centralasia/dealer-website-template']]) {
  need(existsSync(join(repo, dir, '.git')), `${dir} cloned in this folder`, `git clone ${url} ${dir}`);
}

if (problems.length) {
  console.log(`MISSING ${problems.length}:`);
  for (const p of problems) console.log(`- ${p}`);
  console.log('After installing, open a new terminal (or restart the agent) so new tools are found, and run this again.');
  process.exit(1);
}
writeFileSync(setup(repo).file, setup(repo).want);
console.log('OK everything this website needs is installed and working.');
