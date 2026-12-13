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
| `local/<site>` in this repo | Ghost folders, for the preview only: a read-only copy of each dealer repo at its GitHub `main`, ignored by this repo's Git, to try a design change on every dealer's content. A dealer's content is changed in its own clone of `dealer-<site>`, never here | `node scripts/dealers.mjs`, on every prompt here; any change in them is undone |

## How a dealer's website is built

`node scripts/build.mjs <dealer repo> --site <site>` writes a Hugo config whose mounts take only these from the dealer repo:
`content/*.md` (data only: the build stops at HTML or at text after the data), `dealer.yaml` (as `data/dealer.yaml`) and, on a computer, `media/` for the preview.
Everything else comes from here. On Cloudflare the dealer comes from the Worker's `DEALER` build variable, never from the dealer repo.

| On Cloudflare (each dealer's Worker `tca-dealer-<site>`, Settings, Build, connected to its dealer repo) | |
|---|---|
| Root directory | `/` |
| Build command | `git clone --depth 1 --branch "$(cat template.lock)" "https://x-access-token:${TEMPLATE_TOKEN}@github.com/Toyota-Centralasia/dealer-website-template" .dealer-website-template && node .dealer-website-template/scripts/build.mjs . --host` |
| Deploy command | `npx wrangler deploy --config .dealer-website-template/.build/$DEALER/wrangler.json` |
| Preview command | `npx wrangler versions upload --config .dealer-website-template/.build/$DEALER/wrangler.json` |
| Build variables | `DEALER` = `<site>`; `HUGO_VERSION` = `0.170.1`; `TEMPLATE_TOKEN`, encrypted |
| Build watch paths | Production (`main`): `release`. Previews: `preview` |

This repo is private, so the build clones it with `TEMPLATE_TOKEN`: a fine-grained GitHub token of the Toyota-Centralasia organization
with read access to this repo's contents only (Contents: Read-only, nothing else). It expires: make a new one before the date it shows, and
put it in all six Workers. The Worker names don't change, so their custom domains stay attached.

Not tried on Cloudflare yet.

## Tools

| Command | What it does |
|---|---|
| `node scripts/dealers.mjs` | Clones every dealer repo into `local/<site>` and keeps it at GitHub's `main`, in the background; any change there is undone. `--guard` is Claude Code's hook that refuses edits in `local/` |
| `node scripts/preview.mjs local/<site> --site <site>` | The local preview of one dealer: this design with its content, rebuilt on every change in either |
| `node scripts/build.mjs local/<site> --site <site>` | Builds one dealer's website the way the host does |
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

A test with one dealer, Toyota Royal Motors (`dealer-royal-motors`):

- Done: the design moved here; the pages are data, drawn by the template's layouts; the build and the local preview put a dealer's
  content into the design and refuse anything that isn't data; every dealer's pages convert and build as before; the dealer repo's sync
  keeps `.nib` and this template current.
- Not done: a check of each page's fields, the media command and the send for dealer repos, the publisher that uploads media and
  merges, the release Action, Cloudflare.
- This repo was `Dealer-Websites`, where all six sites lived in `site/<site>/`. It was renamed on 2026-12-13 and the design moved in;
  the five other dealers are still on `main`'s `site/` folders until each moves to its own repo with `scripts/split.mjs`.

## Setting up a dealer's computer

Each dealer repo's README has the prompt to give the dealer's AI agent (`dealer/files/README.md`).
