# Toyota dealer website template

The one design of every Toyota dealer website. Read `README.md` first: how this repo, the dealer repos and the ghost folders fit together.

## Rules

1. **One design, every dealer.** Everything here applies to every dealer. A dealer's own words and pictures are in its own repo
   (`local/<site>` here), never in this one.
2. **A page's layout reads its dealer's data.** A new field in a page is optional in the layout, so a dealer whose content doesn't have it
   yet still builds. Try a change on every dealer in `local/` before it is released.
3. **Live data is not design.** `layouts/_partials/data/`, `content/models/_content.gotmpl`, and `companyId` and `countryId` in
   `dealers/<site>.toml` change only when the websites' developer asks for that data change.
4. **The build takes only `content/*.md`, `dealer.yaml` and `media/` from a dealer repo.** Never widen that: it is what keeps the design,
   the data and the publishing out of a dealer's reach.
5. **Releases.** A dealer builds with the template ref its `template.lock` names. Never move a released tag.
6. Follow `.nib/AGENTS.md` for how to work: plain HTML, CSS and JS through Hugo only, nothing to install, media optimized and never replaced.
   Two differences from `.nib`: the pages are data that the layouts draw, and the tools live here, not in each site.

## Commands

See Tools in `README.md`. Every prompt, `node scripts/dealers.mjs` keeps `local/` current (Claude Code runs it by itself).
