# .knowledge: Toyota dealer websites

What people and agents need to know about these sites beyond the code: status, decisions, open questions, and
every way this folder differs from `.nib`. Everyone who can open the repo reads it, so: plain words, no keys or
passwords, no money amounts, no personal data.

**2026-12-13:** this repo, once `Dealer-Websites`, is now the dealer website template: the design, with each dealer's content in its
own repo (see `README.md`). The notes below describe the six sites as they were built here before that move.

## Index

| Item | What | State |
|---|---|---|
| [status.md](status.md) | What the sites are, decisions, what is a placeholder, open questions | active · 2026-12-10, Otto Motors, Taj Motors, BYY and GU made |
| [new-dealer.md](new-dealer.md) | Making the next dealer's website from an existing one | reference · 2026-12-10 |
| [hosting.md](hosting.md) | Cloudflare: setting up, launching and rolling back a site | active · 2026-12-10, all six dealers are connected; what starts a build |

States: `active`, `waiting`, `done`, `proposed`, `reference`, `superseded`. Add or update a row in the same
change as the work.

## Differences from .nib

The same as the TCA websites' (`Toyota-Centralasia/TCA-Website`, which these sites were cloned from), and these sites' own:

- 2026-11-25: many sites in one repo, each a complete Hugo site in `site/<site>/`. Unlike the TCA websites they share one design: the design
  files are the same in every site, copied by `scripts/mirror.mjs`, and the check compares the sites ("One design, every dealer" in `AGENTS.md`).
- 2026-11-25: people with write access publish by merging or by pushing straight to `main`, whichever they choose, without a review.
  Since 2026-12-22 only TCA publishes, after a review: dealers send for review, and a push to `main` builds nothing.
- 2026-11-26: the media storage is Cloudflare R2, one folder per dealer, `https://media.toyota-centralasia.com/dealer-websites/<site>/`, named in each `hugo.toml`
  (`params.media`) so the layouts stay the same for every dealer; `shared/` holds what `site.css` and `site.js` use. It is locked, so a file
  there is never replaced or deleted. The former `/media/...` addresses redirect there (`static/_redirects`).
- 2026-11-25: every site is kept out of search engines (`noindex` under `[params]` in its `hugo.toml`, which also empties its sitemaps) until
  its launch.
- 2026-11-25: no `CLAUDE.md`. Claude Code reads `AGENTS.md`, which imports the rules.
- 2026-11-25: with `--preview` the send prints `SENT <pull request>`, waits for Cloudflare's builds, and then prints one `PREVIEW` line per changed site, not one link.
- 2026-12-02: each site's `release` and `preview` files, not its whole folder, start its Cloudflare builds, so pushing builds nothing (`hosting.md`).
- 2026-11-25: each site has its own `wrangler.jsonc`, with the one build command (Hugo), and its own `package.json` and lock file, because
  Cloudflare reads them from the Worker's root directory, `site/<site>/`.
- 2026-11-25: `url: models.html` in the front matter of `models/_index`, so that its address has no last slash, like every other page's.
- 2026-11-30: `data/drive.json` holds where the wheels are in each model's VOLTS side photo and how long the car is there, so the models banner's cars turn their
  wheels and are drawn to scale (`{{< model-drive >}}`). It describes VOLTS's photos, not the models: measure again when a photo changes.
- 2026-12-02: `data/lockups.json` gives, by model, its name logo (the calculator's lockups), shown beside the key specs' photos from 1280px. Our own artwork, not VOLTS data.
- 2026-11-25: Hugo does more than join pages for live data. VOLTS and Identity are read when the site is built
  (`resources.GetRemote` in `layouts/_partials/data/`), a content adapter (`_content.gotmpl`) makes one page per
  model, and `layouts/_partials/pages/` draws it. This keeps that data in its system (rule
  10) and the pages built ahead like everything else; the alternative, drawing them in the browser, would hide them
  from search engines. `data/` holds their labels and the calculator's rates. Shortcodes put live data into a page, and nothing else.
- 2026-11-25: every address carries its language and the sites use a folder (`models/`), so
  pages link from the root (`/ru/service`); the check asks for root links.
- 2026-11-25: `i18n/` in each site, besides the page files per language, holds the frame's texts, so the navigation,
  footer and dialogs stay one file each.
- 2026-11-25: `static/index.html` redirects the bare address in the local preview; on Cloudflare `_redirects` does.
- 2026-11-25: files from other websites, loaded only by `site.js`: the ADP web components (the Tickets forms) from
  jsDelivr, and CARTO map tiles. The CARTO key is a public key that the browser sends anyway.
- 2026-11-25: images taken over from the TCA websites were already optimized AVIF and were copied as they were, not through the media command.
