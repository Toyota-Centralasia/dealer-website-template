# A Toyota dealer's website: the rules for its content repo

You are working in one dealer's repo (`dealer-<site>`). It holds that dealer's content only: the words and pictures of its website.
The design, the pages' layout and the live data are the same for every dealer and come from `.dealer-website-template`, which is
read-only here, like `.nib`. Follow `.nib/AGENTS.md` for everything else: how to reply, the sync, saving, previews, publishing.

## What you can change

| Path | What it is |
|---|---|
| `content/<page>.<language>.md` | One page in one language. Only the front matter between the `---` lines: the page's `title` and `description`, then one field per section of the page. The legal pages also have their text below the front matter, in Markdown |
| `dealer.yaml` | The dealer's email, and its social links (`name`, `icon`, `url`) |
| `media/` | New pictures, video and PDFs, made by the media command, until they are sent |

Nothing else. The build takes nothing else from this repo, so a change anywhere else does nothing, or stops the website from being
published. Never add HTML to a page: the build drops it.

## Texts

- In a text, `*word*` is the brand's red, `**word**` is bold, and a new line breaks the line.
- Every change of words is made in every language of the page (`.uz.md` and `.ru.md`, or `.ru.md` and `.tk.md` / `.tg.md`), unless
  the person names one.
- A list (offers, slides, reviews, team, ...) is a YAML list: add, remove or reorder its items, keeping each item's fields.

## Not yours

- **Models, trims, colours, prices, specs, branches, phones, opening hours** come from VOLTS and Identity when the website is built.
  Say where they are changed (VOLTS for models and prices, Identity for branches) and that the website shows the change after its next publish.
- **The design** (colours, layout, sections, menus, labels, forms) is the same for every dealer. Say in one line that the dealers share
  one design and that the websites' admin changes it for all of them.
- **The address, the languages and where the website is published** are set in the template by its admin.

## Commands

From this repo's folder:

| Command | What it does |
|---|---|
| `node .dealer-website-template/scripts/sync.mjs` | Every prompt (Claude Code runs it by itself): keeps `.nib` and `.dealer-website-template` current and read-only, and brings GitHub's latest `main` in |
| `node .dealer-website-template/scripts/preview.mjs --html` | The local preview of this website, rebuilt on every change. Prints its address |
| `node .dealer-website-template/scripts/build.mjs . --site <site> --html` | Builds the website the way the host does, into `.dealer-website-template/.build/<site>/public/` |

The media command, the check and the send are not written yet for dealer repos.

While the pages move from HTML to data, some pages are still `content/<page>.<language>.html`, and the preview and the build need
`--html` to take them. Change such a page's words only inside its tags, and never its tags or classes.
