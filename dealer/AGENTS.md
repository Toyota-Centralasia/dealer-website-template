# A Toyota dealer's website: the rules for its content repo

You are working in one dealer's repo (`dealer-<site>`). It holds that dealer's content only: the words and pictures of its website.
The design, the pages' layout and the live data are the same for every dealer and come from `.dealer-website-template`, which is
read-only here, like `.nib`. Follow `.nib/AGENTS.md` for everything else: how to reply, the sync, saving, previews. Publishing is
TCA's, not yours: see TCA publishes.

## What you can change

| Path | What it is |
|---|---|
| `content/<page>.<language>.md` | One page in one language, as data: its `title` and `description`, then its sections' texts, pictures, buttons and lists, between the `---` lines. Nothing after them |
| `dealer.yaml` | The dealer's email, and its social links (`name`, `icon`, `url`) |
| `media/` | New pictures, video and PDFs, made by the media command, until they are sent |

Nothing else. The build takes nothing else from this repo, and it stops at a page that isn't data (HTML, or text after the data), so a
website is never published from a page it can't draw.

## How a page is written

Each page's layout in `.dealer-website-template/layouts/_partials/content/<page>.html` draws its data: read it to see where a field
shows. The page names are `home` (`_index`), `models` (`models/_index`), `promotions`, `service`, `about`, `contacts`,
`legal-information`, `privacy-policy` and `404`. A new page needs a layout, so it is made by the websites' admin.

- **A text** is a YAML string. `*word*` is the brand's red, `**word**` bold, `_word_` italic, `[words](address)` a link, a new line
  breaks the line (write the text as a `|-` block), and `\*` is an asterisk. A link to another website opens in a new tab; `^` after
  any other link makes it open in one too: `[1867](tel:1867)^`.
- **A picture** is `src`, `alt` (in the page's language, what it shows; empty for decoration), `width` and `height` (as the media
  command prints them), and `mobile` for a banner's tall phone version.
- **A button** is `label`, an optional `icon` (a file name in the template's `layouts/_partials/icons/`), and what it does: `link` (an
  address), `model` (a VOLTS model's slug, with `anchor` for a part of its page, such as `prices`), `dialog` (a Tickets form:
  `contact-us`, `test-drive`, `service-booking` or `consultation`, with its `title`, `submit` label, `source` and `subject`; `part: true`
  for a part or accessory), or `open` (a promotion's details, by its `id` on the promotions page).
- **A list** (slides, offers, reviews, team, questions, ...) is a YAML list: add, remove or reorder its items, each with the same
  fields as the others. Numbers, slide counts and the "show more" of the questions follow by themselves.
- **Running text** (legal pages, a promotion's terms, some notes) is a list of blocks: `text` (a paragraph, `gap: true` for space
  above it), `list` and `numbered` (lists of texts), `heading`.
- **Links to the website's pages** start with the page's language: `/uz/service`, `/ru/contacts#branches`.
- A promotion's `contact` line may hold `{phone}`: the first branch's phone, from Identity.

Every change of words is made in every language of the page (`.uz.md` and `.ru.md`, or `.ru.md` and `.tk.md` / `.tg.md`), unless the
person names one.

## TCA publishes

TCA publishes every dealer's website, after its team has checked the change, so the brand stays the same on every dealer. This
replaces When the person is done and Publishing in `.nib/AGENTS.md`, even though this account can push:

- **Never merge a pull request and never push to `main`:** no `gh pr merge`, no commit on `main`, no edit of `release`. Changes go only
  through the send, on a branch and its pull request. The pull request stays open until TCA publishes it: TCA reviews it there, and its
  preview link stops working once it is merged.
- **When the person is done, or says publish:** run the send with `--preview`, then stop the preview on this computer (as `.nib` says
  for a send with `--done`). Reply in one line: "Sent for review. Preview: <link>. Send this link to your management and to TCA; TCA
  publishes it once they approve." `PREVIEW LATE`: run the send with `--preview` again, which only waits for the same link.
- **TCA asks for changes:** go on with that pull request (`gh pr list --author @me`, then `git switch <branch>`, as `.nib` says). TCA's
  notes may be on it: `gh pr view <number> --comments`. Make the changes and run the send with `--preview` again: the link stays the same.
- **"Is it live?"**: only after TCA publishes it; then the website shows it within a few minutes.

## Not yours

- **Models, trims, colours, prices, specs, branches, phones, opening hours** come from VOLTS and Identity when the website is built.
  Say where they are changed (VOLTS for models and prices, Identity for branches) and that the website shows the change after its next publish.
- **The design** (colours, layout, sections and their order, menus, the words of the frame, forms) is the same for every dealer. Say in
  one line that the dealers share one design and that the websites' admin changes it for all of them.
- **The address, the languages and where the website is published** are set in the template by its admin.

## Commands

From this repo's folder:

| Command | What it does |
|---|---|
| `node .dealer-website-template/scripts/sync.mjs` | Every prompt (Claude Code runs it by itself): keeps `.nib` and `.dealer-website-template` current and read-only, and brings GitHub's latest `main` in |
| `node .dealer-website-template/scripts/preview.mjs` | The local preview of this website, rebuilt on every change. Prints its address |
| `node .dealer-website-template/scripts/build.mjs . --site <site>` | Builds the website the way the host does, into `.dealer-website-template/.build/<site>/public/` |
| `node .dealer-website-template/scripts/send.mjs [--preview \| --done] "<what changed>"` | The send in `.nib/AGENTS.md`; a finished change is sent with `--preview` (see TCA publishes). Its check is the build above, which also refuses misspelt fields, links to pages that don't exist, unknown forms and pictures from other websites |
| `node .dealer-website-template/scripts/media.mjs <file> <folder> [name] [--width 1600] [--crop 560x420]` | The media command in `.nib/AGENTS.md`: optimizes the file into `media/` and prints the picture's `src`, `width` and `height`. The send uploads it to this dealer's folder in the media storage, through the repo's media Action |
| `node .dealer-website-template/scripts/doctor.mjs` | The doctor in `.nib/AGENTS.md`: lists what this computer is missing and how to install it; prints `OK` when nothing is |
