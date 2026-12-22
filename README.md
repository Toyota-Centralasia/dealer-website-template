# Toyota dealer website template

The one design of every Toyota dealer website in Central Asia. Each dealer's content lives in its own repo, `dealer-<site>`, and its
website is built by putting that content into this design. A dealer repo can change its words and pictures only: the layouts, styles,
labels, forms, live data (VOLTS and Identity) and where the website is published are here.

To change the design, open this folder in your AI agent and ask it, in your own words. The agent follows `AGENTS.md`.

## Start here

You need a GitHub account that the websites' admin has invited to this repo: accept the invitation in your email first. Then open your
AI agent (Claude Code, Codex, Cursor or another) in an empty folder and give it this:

```text
Set up this computer so that I can change the design of the Toyota dealer websites with you. The design is the GitHub repo
https://github.com/Toyota-Centralasia/dealer-website-template.

1. Install what is missing, with the computer's package manager (winget on Windows, Homebrew on macOS), asking me to allow each
   install when needed: Git, GitHub CLI (gh), Node.js 22 or newer, Hugo extended 0.158 or newer, ffmpeg and Ghostscript.
2. Sign me in to GitHub: gh auth login --web, then gh auth setup-git. Use the account that was invited to the repo.
3. Clone the repo into a folder named repos in my home folder:
   gh repo clone Toyota-Centralasia/dealer-website-template ~/repos/dealer-websites/dealer-website-template
4. In that folder, run node scripts/dealers.mjs. It brings .nib and a read-only copy of every dealer's website into local/; wait
   until they are there, then read AGENTS.md and .nib/AGENTS.md and follow them from now on.
5. Start the preview of one dealer (node scripts/preview.mjs local/royal-motors --site royal-motors) and show me the website.
6. Tell me to open my agent in ~/repos/dealer-websites/dealer-website-template from now on, and that I can ask for changes in my own
   words.
```

A dealer's own words and pictures are changed in that dealer's repo, not here: each dealer repo's README has its own prompt.

## How the repos fit together

| Repo | Holds | Kept current by |
|---|---|---|
| `dealer-website-template` (this one) | The design: `layouts/`, `static/`, `i18n/` (per language), `countries/<countryId>/` (labels, rates and forms per country), `data/`, `dealers/<site>.toml` (each dealer's address, name, languages, Identity ids and media folder), the tools in `scripts/`, the rules for dealer repos in `dealer/` | |
| `dealer-<site>` | One dealer's `content/` (one file per page and language), `dealer.yaml` (email, social links), `release`, `template.lock` | |
| `.nib` and `.dealer-website-template` in a dealer repo | Ghost folders: clones nobody edits, ignored by the dealer repo's Git | The dealer repo's sync, on every prompt: `.nib` at its `main`, this template at the release `template.lock` names |
| `local/<site>` in this repo | Ghost folders, for the preview only: a read-only copy of each dealer repo at its GitHub `main`, ignored by this repo's Git, to try a design change on every dealer's content. A dealer's content is changed in its own clone of `dealer-<site>`, never here | `node scripts/dealers.mjs`, on every prompt here; any change in them is undone |

## How a dealer's website is built

`node scripts/build.mjs <dealer repo> --site <site>` writes a Hugo config whose mounts take only these from the dealer repo:
`content/*.md` (data only: the build stops at HTML or at text after the data), `dealer.yaml` (as `data/dealer.yaml`) and, on a computer, `media/` for the preview.
Everything else comes from here. On Cloudflare the dealer comes from the Worker's `DEALER` build variable, never from the dealer repo.

| On Cloudflare (each dealer's Worker `tca-dealer-<site>`, Settings, Build, connected to its dealer repo) | |
|---|---|
| Root directory | `/` |
| Build command | `git clone --depth 1 --branch "$(cat template.lock)" https://github.com/Toyota-Centralasia/dealer-website-template .dealer-website-template && node .dealer-website-template/scripts/build.mjs . --host` |
| Deploy command | `node .dealer-website-template/scripts/deploy-guard.mjs && npx wrangler deploy --config .dealer-website-template/.build/$DEALER/wrangler.json` |
| Preview command | `npx wrangler versions upload --config .dealer-website-template/.build/$DEALER/wrangler.json` |
| Build variables | `DEALER` = `<site>`; `HUGO_VERSION` = `0.170.1`; `DEALERS_GITHUB_TOKEN`, encrypted: a fine-grained token of the Toyota-Centralasia organization for this repo and the six dealer repos, read-only Deployments, Environments and Metadata, nothing else |
| Build watch paths | Production (`main`): one path that no repo has, set only in the dashboard and never written down here. Previews: `preview` |
| Deploy hook | One, on `main`. Its URL is the secret `DEPLOY_HOOK_<SITE>` (`ROYAL_MOTORS`, `A_AUTO`, ...) of this repo's `production` environment, and nowhere else |

This repo is public, so the build clones it without a token. The Worker names don't change, so their custom domains stay attached.

## Publishing: TCA only

Dealers never publish. A dealer's agent sends a finished change as a pull request with a preview link, and the dealer sends that link to
its management and to TCA. TCA's agent, in this repo, reviews it (`scripts/review.mjs`) and, once TCA approves, publishes it
(`scripts/publish.mjs`): it merges the pull request, starts `.github/workflows/deploy.yml`, which calls the Worker's deploy hook, and
records the publish as a GitHub deployment
(`production`) of the dealer repo.

A push to a dealer's `main` builds nothing, because production's watch path matches no file: a dealer who merges or pushes there by hand
changes nothing live. The next review lists such commits, and TCA publishes only once it accepts them. Cloudflare still builds some
pushes whatever the watch paths say (no changed files, 20 or more commits, 3,000 or more files), so the deploy command starts with
`scripts/deploy-guard.mjs`: it deploys only a commit that one of TCA's managers approved, which `publish.mjs` records as a GitHub
deployment of the dealer repo before it starts the build. Every live build writes the commit it built into `/build.txt`, and
`publish.mjs` waits until the Worker serves it.

Only TCA's managers can put a website live. The hooks are secrets of this repo's `production` environment (Settings, Environments),
whose required reviewers are TCA's managers and which only `main` may use: the deploy workflow waits until one of them approves it, and
`publish.mjs` approves it with the manager's own account, so for anyone else it never runs. The same reviewer list is who counts as
TCA in the review. A manager also needs write access to this repo (to start the workflow) and to the dealer repos (to merge). Anyone
with a hook's URL can start that dealer's live build: it is made, or replaced if it leaks, in the Worker's Settings, Build, Deploy Hooks,
and goes only into the environment's secret.

Not tried on Cloudflare yet.

## Tools

| Command | What it does |
|---|---|
| `node scripts/dealers.mjs` | Clones every dealer repo into `local/<site>` and `.nib` into `.nib`, and keeps them at GitHub's `main`, in the background; any change there is undone. `--guard` is Claude Code's hook that refuses edits in `local/` and `.nib` |
| `node scripts/preview.mjs local/<site> --site <site>` | The local preview of one dealer: this design with its content, rebuilt on every change in either |
| `node scripts/build.mjs local/<site> --site <site>` | Builds one dealer's website the way the host does |
| `node scripts/send.mjs [--preview \| --done] "<what changed>"` | Run from a dealer repo, through `.dealer-website-template/`: the dealer's send |
| `node scripts/review.mjs [<preview link \| pull request link>]` | TCA: what a dealer's pull request changes and what breaks the rules; without a link, every dealer's open pull requests and unpublished commits on `main` |
| `node scripts/publish.mjs <link> --head <sha> [--accept-main]` | TCA's managers: merges an approved pull request and starts the dealer's live build through the deploy workflow. `--deploy <site>` starts the live build of the dealer's `main` as it is |
| `node scripts/media.mjs <file> <folder> [name]` | Run from a dealer repo: optimizes a file into its `media/`, for the send to upload |
| `node scripts/doctor.mjs` | Run from a dealer repo: what the computer is missing. The sync asks for it again whenever this file changes |
| `node scripts/compare.mjs <build> <build>` | For the move: compares two builds page by page (VOLTS's photo signatures, white space and how a character is written left out) |
| `node scripts/split.mjs <Dealer-Websites folder> <site> <dealer repo folder>` | For the move: makes a dealer repo from its folder in the old repo: its pages as data, `dealer.yaml`, and the files in `dealer/files/` |

## Pages as data

A dealer's page is data only: `content/<page>.<language>.md` with its texts, pictures, buttons and lists between the `---` lines.
The layout for each page, `layouts/_partials/content/<page>.html`, writes all of its HTML; `text.html`, `button.html`, `blocks.html`,
`image.html` and `picture.html` there draw the pieces every page shares. The live sections (models, branches) are the partials in
`layouts/_partials/live/`. `dealer/AGENTS.md` tells a dealer's agent how a page is written.

`scripts/split.mjs` takes an old page apart with `scripts/pages.mjs` (one function per page) and `scripts/html.mjs`. Every dealer
was taken apart and built again, and compared with its build in the old repo (`scripts/compare.mjs`, which ignores white space and how
a character is written): Royal Motors, A-Auto, Otto Motors and Taj Motors are the same page by page. Two differences are kept on
purpose: BYY's Turkmen promotions banner button is now read out with the words it shows, and GU's flag beside its branches is
BYY's copy of the same picture, as the flag is the country's.

The design's own pictures (404, the quotation mark, the history's line, the contact icons) are linked from `params.design` in
`hugo.toml`, where they were first uploaded.

## Status

- Done: the design moved here and `main` is the template; all six dealers have their own repo, with their pages as data, and build as
  before; the build and the local preview put a dealer's content into the design and refuse anything that isn't data.
- Moving: each Worker, from this repo's old `site/<site>` folders to its dealer repo (Royal Motors first). Until a Worker moves, its site
  stays on its last deploy.
- Not done: a check of each page's fields, the media command and the send for dealer repos, the release Action.
- TCA publishes (2026-12-22): written, not yet tried on Cloudflare; each Worker needs its watch path and deploy hook first.

## Setting up a dealer's computer

Each dealer repo's README has the prompt to give the dealer's AI agent (`dealer/files/README.md`).
