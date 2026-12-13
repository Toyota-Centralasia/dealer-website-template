# Toyota dealer website template

The one design of every Toyota dealer website in Central Asia. Each dealer's content lives in its own repo, `dealer-<site>`, and its
website is built by putting that content into this design. A dealer repo can change its words and pictures only: the layouts, styles,
labels, forms, live data (VOLTS and Identity) and where the website is published are here.

## How the repos fit together

| Repo | Holds | Kept current by |
|---|---|---|
| `dealer-website-template` (this one) | The design: `layouts/`, `static/`, `i18n/` (per language), `countries/<countryId>/` (labels, rates and forms per country), `data/`, `dealers/<site>.toml` (each dealer's address, name, languages, Identity ids and media folder), the tools in `scripts/`, the rules for dealer repos in `dealer/` | |
| `dealer-<site>` | One dealer's `content/` (one file per page and language), `dealer.yaml` (email, social links), `release`, `template.lock` | |
| `.nib` and `.dealer-website-template` in a dealer repo | Ghost folders: clones nobody edits, ignored by the dealer repo's Git | The dealer repo's sync, on every prompt: `.nib` at its `main`, this template at the release `template.lock` names |
| `local/<site>` in this repo | A clone of each dealer repo, ignored by this repo's Git, to try a design change on every dealer's content | `node scripts/dealers.mjs`, on every prompt here |

## How a dealer's website is built

`node scripts/build.mjs <dealer repo> --site <site>` writes a Hugo config whose mounts take only these from the dealer repo:
`content/*.md` (no HTML, no Hugo code), `dealer.yaml` (as `data/dealer.yaml`) and, on a computer, `media/` for the preview.
Everything else comes from here. On Cloudflare the dealer comes from the Worker's `DEALER` build variable, never from the dealer repo.

| On Cloudflare (each dealer's Worker, connected to its dealer repo) | |
|---|---|
| Build command | `git clone --depth 1 --branch "$(cat template.lock)" https://github.com/Toyota-Centralasia/dealer-website-template .dealer-website-template && node .dealer-website-template/scripts/build.mjs . --host` |
| Deploy command | `npx wrangler deploy --config .dealer-website-template/.build/$DEALER/wrangler.json` |
| Build variable | `DEALER=<site>` |
| Build watch paths | `release`, `preview` |

Not tried on Cloudflare yet.

## Tools

| Command | What it does |
|---|---|
| `node scripts/dealers.mjs` | Clones every dealer repo into `local/<site>` and keeps it at GitHub's `main`, in the background |
| `node scripts/preview.mjs local/<site> --site <site>` | The local preview of one dealer: this design with its content, rebuilt on every change in either |
| `node scripts/build.mjs local/<site> --site <site>` | Builds one dealer's website the way the host does |
| `node scripts/compare.mjs <build> <build>` | For the move: compares two builds page by page (VOLTS's photo signatures left out) |
| `node scripts/split.mjs <Dealer-Websites folder> <site> <dealer repo folder>` | For the move: makes a dealer repo's content from its folder in the old repo |

`--html` takes pages still written as HTML, while the pages move to data.

## Status

A test with one dealer, Toyota Royal Motors (`dealer-royal-motors`):

- Done: the design moved here; the build and the local preview put a dealer's content into it; Royal Motors builds exactly as it did in
  the old repo (every page compared); the dealer repo's sync keeps `.nib` and this template current.
- Not done: the pages as data (they are still HTML), the schema check, the media command and the send for dealer repos, the publisher
  that uploads media and merges, the release Action, Cloudflare.

## Setting up a dealer's computer

Give this to the dealer's AI agent (Claude Code, Codex, Cursor or another):

```text
Set up this computer to edit our Toyota dealer website with you.

1. Install what is missing: Git, GitHub CLI (gh), Node.js 22 or newer, Hugo (extended, 0.158 or newer), ffmpeg and Ghostscript.
   Use the computer's package manager (winget on Windows, Homebrew on macOS). Ask me to allow each install if you need to.
2. If I have no GitHub account, walk me through making one at https://github.com/signup. I do the email check myself.
3. Sign in: gh auth login --web. Then tell me my GitHub username and ask me to send it to the websites' admin, who invites me to
   our dealer's repo. Wait until I say I have accepted the invitation in my email.
4. Clone our dealer's repo into a folder named after it, in a folder for repos in my home folder:
   gh repo clone Toyota-Centralasia/dealer-<our dealer> . The admin tells me the name.
5. In that folder, run: git clone https://github.com/Toyota-Centralasia/dealer-website-template .dealer-website-template
   then node .dealer-website-template/scripts/sync.mjs, and read the files it names.
6. Start the preview (node .dealer-website-template/scripts/preview.mjs) and show me our website.
```
