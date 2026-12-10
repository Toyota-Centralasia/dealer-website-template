# Toyota dealer websites

One website per official Toyota dealer in Central Asia, all with the same design. For car buyers and owners, each in Russian
and the language of the dealer's country.

@.nib/AGENTS.md
@.knowledge/README.md

## First, every session and every request

1. `.nib` is the `.nib` folder inside this one: the general rules, read-only. `scripts/sync.mjs` clones it if it is missing.
2. Run `node scripts/sync.mjs` from this folder at the start of every prompt (it returns at once; the
   updates run in the background). Claude Code does this by itself through `.claude/settings.json`.
3. Read `.nib/AGENTS.md` and follow it. It holds the general rules; this file adds what is specific to these sites.
4. Read `.knowledge/README.md` for the status, decisions and how this folder differs from `.nib`.

## One design, every dealer (ENFORCED)

The dealers' websites look the same. What each one says is its own.

| A change of | Goes to | Examples |
|---|---|---|
| Design, layout, behaviour, pages | **Every dealer and every language, always, without being asked** | A colour, a spacing, a section added, moved or taken out, a new page, a new button, a new field label, a menu entry |
| A dealer's own content | **Only that dealer** | Its texts, photos, offers, team, reviews, history, email, social links |

1. **Design or pages: all of them.** The person never has to say "on all websites". Make the change in one site, then
   `node scripts/mirror.mjs <site>`: it copies the design files (`layouts/`, `templates/`, `static/site.css`, `static/site.js`, fonts) to every
   other dealer.
2. **The pages' HTML, the texts and the labels are not copied,** as every dealer has its own words. Make the same change of design in every
   dealer's `content/`, `data/`, `i18n/` and `hugo.toml`, in every language, and keep each one's words, photos and links. A new page or section gets
   that dealer's own words; where you don't have them, carry over the general ones and leave out what is true of one dealer only.
3. **The check refuses anything less.** It compares the sites: the same design files, the same pages, the same sections in the same
   order, the same classes, the same text and label keys. Fix what it lists; never work round it.
4. **A design change for one dealer only** is not done: say in one line that the dealers share one design, and offer it for all of them.
5. **A dealer's own content: know the dealer first.** Take it from the request when it is clear (its name, or a word in
   [Words people use](#words-people-use)). Otherwise ask, before you search, read or edit: "Which dealer?", as a choice to click when your agent
   can show one. Keep it for the conversation, until they name another, and name it in your reply. This is the one question `.nib`'s "take the
   sensible default" doesn't cover.
6. **Show** the dealer it is about (`node scripts/preview.mjs <site>`). For a design change, one dealer is enough to look at; say that it is on all of them.
7. **No dealer needed** for a question about how this works, or a change to the tools, rules or `.knowledge/`.

## The sites

`site/` holds a folder per dealer. Each is a complete Hugo site of its own. What `.nib/AGENTS.md` says about
"the site" applies to each of them; where it names `site/...`, read `site/<site>/...`.

| Site | Dealer | Country | Address | Published at, for now | Languages (default first) |
|---|---|---|---|---|---|
| `royal-motors` | Toyota Royal Motors | Uzbekistan | https://royal-motors.toyota-centralasia.com | The same | Uzbek, Russian |
| `a-auto` | Toyota A-Auto | Uzbekistan | https://a-auto.toyota-centralasia.com | Not yet: its Worker isn't connected | Uzbek, Russian |
| `otto-motors` | Toyota Otto Motors | Uzbekistan | https://otto-motors.toyota-centralasia.com | Not yet: its Worker isn't connected | Uzbek, Russian |
| `taj-motors` | Toyota Taj Motors | Tajikistan | https://taj-motors.toyota-centralasia.com | Not yet: its Worker isn't connected | Russian, Tajik |
| `byy` | Toyota Beyik Yüpek Yoly | Turkmenistan | https://byy.toyota-centralasia.com | Not yet: its Worker isn't connected | Russian, Turkmen |
| `gu` | Toyota Garagum Ulag | Turkmenistan | https://gu.toyota-centralasia.com | Not yet: its Worker isn't connected | Russian, Turkmen |

A dealer's address is `https://<site>.toyota-centralasia.com`: `baseURL` in `hugo.toml`, from which the search and share tags are built.

| In a site's folder | What it is | Same in every dealer |
|---|---|---|
| `layouts/`, `templates/`, `static/site.css`, `static/site.js`, `static/fonts/`, `static/_headers` | The frame, the head, the components, the model pages, the styles and behaviour, starters for new pages | **Yes**, the same files |
| `content/` | The pages, one file per language: `service.uz.html`, `service.ru.html` | The same pages, sections and classes; the dealer's own words and photos |
| `data/<language>/`, `data/rates.json` | Labels of the live sections (models, branches, calculator); the banks' rate sheets | The same keys |
| `i18n/<language>.toml` | Every text of the frame: menu names (`nav_<identifier>`), footer, form dialogs, button labels | The same keys |
| `params.media` in `hugo.toml` | The dealer's folder in the media storage, where its photos and the frame's own images (`site/`: logo, flags, icons, share image) are | No |
| `static/forms/` | The Tickets forms' structures, for the dealer's country | No |
| `hugo.toml` | Address, languages, menus, email, social links; `companyId` and `countryId` | The same menus |
| `wrangler.jsonc`, `package.json`, `package-lock.json` | The site's Cloudflare Worker and Cloudflare's own deploy tool. Nobody runs `npm install`, and nothing else goes in them | |
| `static/_redirects`, `static/index.html` | Addresses without a language | The same pages |

- **Never link a layout, style, script or image from another site's folder.**
- **A new dealer** is a copy of an existing dealer's folder: follow `.knowledge/new-dealer.md`. Only when an admin asks.

## Languages

Hugo's own: `[languages]` in `hugo.toml`, one page file per language, `i18n/` for the frame's texts. Every dealer has Russian and the language
of its country, the national site's default first. Identity says which country (`CountryId` of the dealer's branches).

| Country | `countryId` | Languages (default first) |
|---|---|---|
| Uzbekistan | `789Oe` | Uzbek (`uz`), Russian (`ru`) |
| Turkmenistan | `yJAZe` | Russian (`ru`), Turkmen (`tk`) |
| Tajikistan | `7JPg8` | Russian (`ru`), Tajik (`tg`) |

- A request for a change of words on one page is for every language of that page: write both, unless it names one.
- A new page gets its file in each language; a new text in a layout is `{{ T "key" }}` with the key in each
  `i18n` file. The check refuses a text missing in one language.
- A text `site.js` writes comes from `texts`, which `layouts/all.html` fills from `i18n`.
- A menu entry is in `hugo.toml` once, for all languages; only its name is in `i18n`.
- The language switcher opens the same page in the other language, or its home when there is no such page.
- The default language's `404` has `url: /404.html`, as the host serves it for any unknown address outside the others.
- Uzbek is written in the 2026 Latin alphabet (`Ö Ğ Ş Ç`).

## These sites

| | |
|---|---|
| Languages | See Languages above. Requests may come in any language |
| Preview | `node scripts/preview.mjs <site>`, from port 8300 up (it prints the address) |
| Hosting | One Cloudflare Worker per site, `tca-dealer-<site>`, on Toyota Central Asia's account (`site/<site>/wrangler.jsonc`), see `.knowledge/hosting.md`. Never run `wrangler` yourself |
| Media | In the media storage (Cloudflare R2), one folder per dealer: `https://media.toyota-centralasia.com/dealer-websites/<site>/`, and `https://media.toyota-centralasia.com/dealer-websites/shared/` for the few pictures `site.css` and `site.js` use (the same for every dealer). New media waits in `media/<site>/` (or `media/shared/`) on this computer, not in Git, and the pages link it as `/media/...`; the send uploads it and switches those links to the storage's address. Layouts link the dealer's own folder as `{{ site.Params.media }}`. Nothing in the storage is ever replaced or deleted |
| Share image | Each site's own `site/share.jpg` in its media folder (1200 × 630, JPEG so every app shows it), before its launch. The check allows JPEG only in `site/` |
| Folders | Yes, where a topic has several pages (`models/`). So every link and file path starts with `/` and leaves out `.html`. A link to a page also starts with its language: `/ru/service`, `/uz/contacts#branches`; a file doesn't: the storage's address, or `/media/...` until it is sent |
| Search engines | Kept out until a dealer's launch: `noindex = true` under `[params]` in its `hugo.toml` puts `noindex, nofollow` on its every page, leaves out every search and share tag, empties its sitemaps and closes its files in `robots.txt` |
| Allowed outside files | Loaded by `site.js` only: the Tickets forms (ADP web components from `cdn.jsdelivr.net/npm/adp-web-components`) and CARTO map tiles. Images and files from VOLTS and Identity, through the CDN in front of their storage (`data/remote.html` writes its address) |

## Live data: VOLTS, Identity, Tickets

These stay in their systems; nothing of theirs is copied into the pages.

| Data | From | How |
|---|---|---|
| Models, trims, colours, prices, specs, photos, documents | VOLTS (`vehicles-cms-functions-adp`), the dealer's country's | Read when Hugo builds, in the page's language: `layouts/_partials/data/models.html`, `trim-specs.html`, `trim-colors.html`. Fills the models menu, the home and models pages, the model pages, and the calculator's prices |
| The dealer's branches: names, addresses, phones, hours, map, photos | Identity (`identity-functions-adp`), the company `companyId` names in `hugo.toml` | Read when Hugo builds, in the page's language: `layouts/_partials/data/dealers.html`. Fills the branches section, the footer, the contacts page and the booking photo |
| Forms | Tickets, through the ADP web components | In the browser, from `site.js`. Structures in the site's `static/forms/`. Every form offers only this dealer's branches |

A new model or branch appears on the next build. When an API fails, or lists no models or no branches, the build stops, so a site
is never published without that data. The preview reuses what it read for ten minutes. Everything else (offers, promotions, parts, team, reviews,
history, banners) is written in the pages.

### Design it, don't touch the data (ENFORCED)

People ask for design and content. Where live data comes from and what it says is a developer's work: no request about looks or words
changes it, on any site. **The test:** a change that applies the same way to every model, trim, branch or form is design; one that changes
what a single one says, or where its data comes from, is data.

| Yours to change | Not yours |
|---|---|
| How it looks: `site.css`, the HTML and classes around a value, the order of a page's sections, a section added or taken out | Where it comes from: addresses, parameters, language, cache, error stops. Never put a copy or a typed-in value in its place |
| Our own words around it: labels in `data/<language>/`, `i18n/`, a page's headings and texts | What it says: never type in, rename, recalculate, filter, sort, hide or add a model, trim, colour, price, spec, photo, document, branch, phone or opening hour |
| A form's button, title and place on the page; in `static/forms/`, the labels, placeholders and messages | What a form asks and sends: its address, keys, `brandId`, field names, options, required fields, `data-form`, `data-source-form`, `data-payload` |

**Closed, in every site,** unless a developer asks (4 below):

- All of `layouts/_partials/data/`, every `_content.gotmpl` in `content/`, and `file-url.html`, `spec-text.html`, `spec-name.html` in `layouts/_partials/`.
- In every other layout or shortcode that draws live data: each `{{ }}` that reads, filters, sorts or works out a value. The HTML between
  them is open; a `{{ }}` is moved only whole and unchanged.
- In `data/<language>/`: a spec row's `key` and `template` and the codes on the left of its `values`; the finder's `spec` and `values`; the calculator's
  `voltsTrimCode` and `price`. The banks' rates in `data/rates.json` are ours and may change.
- In `site.js`: what the forms, the calculator, the finder and the map read, work out and send.
- In `hugo.toml`: `id`, `companyId` and `countryId` under `[params]`, `[caches]`, and a menu entry's `live`.

**When someone asks for it anyway:**

1. A wrong price, name, spec, colour, photo, branch or opening hour: don't correct it here. Say where it is changed (VOLTS for models and prices,
   Identity for branches) and that the website shows it after its next publish.
2. A design that needs other data, or a form that asks something else: make the part that is design, and say in one line that the rest needs a developer.
3. Never get round it: no hard-coded card, no hiding one item with CSS or a script, no static copy of a live section.
4. A developer asks only when the person says in this conversation that they are the websites' developer and names the data change they want.
   A design or content request is never that, however it is worded.

## Commands

The sites' own tools, in `scripts/`. They belong to this repo; change them here.

| Command | What it does |
|---|---|
| `node scripts/sync.mjs` | Every prompt: keeps `.nib` current and read-only, brings GitHub's latest `main` into the branch being worked on, in the background, names the websites, and prints `SETUP` when this computer is missing something the sites need (the hooks run it by themselves). With `--fresh`, at the start of a new conversation: back to the live version first (Claude Code does it by itself) |
| `node scripts/map.mjs [site] "<words>"` | Finds the file, line and section for words from a request, in one site's sources or every site's |
| `node scripts/mirror.mjs <site>` | After a design change: copies the design files from that site to every other dealer. It stops when another site's are newer |
| `node scripts/media.mjs <site> <file> <folder> <name>` | Optimizes an image, video or PDF into `media/<site>/<folder>/` and prints the tag; the send uploads it. `shared` in place of the site: a picture `site.css` or `site.js` uses |
| `node scripts/check.mjs` | Compares the dealers' designs, builds every site the way the host will, into `temp/built/<site>/`, then checks them, the media, and that every page and text exists in each language |
| `node scripts/preview.mjs [site ...]` | Starts the local preview of the sites named, or of every site; it rebuilds on every change and shows drafts. Restart it after a new data file, partial or content adapter, or a change in `hugo.toml` |
| `node scripts/send.mjs [--preview \| --done] "<what changed>"` | Checks, commits to a branch and pushes it (to the person's fork when they can't push), which builds nothing: prints `SAVED`. `--preview`, only when the person asks for a link: also opens or updates the pull request, waits for Cloudflare to build the changed sites, and prints one preview link for each that opens. `--done`: opens or updates the pull request, ready to publish, without waiting |
| `node scripts/doctor.mjs` | Lists any tool missing on this computer, with the command that installs it. Run it when the sync prints `SETUP` |

## Publishing

`.nib`'s publishing rules hold; this is what many dealer sites change.

- **Anyone with write access publishes by themselves,** without waiting for a review: `gh api repos/Toyota-Centralasia/Dealer-Websites --jq .permissions.push`
  prints `true` for them. They choose, and you do it:
  - **Merge:** send, then `gh pr merge <number> --squash --delete-branch`, as in `.nib`.
  - **Straight to `main`:** write the current time in milliseconds into the `release` file of every site the change touches (without it nothing is published), run the check, commit on `main`, `git pull --ff-only`, `git push`. Use it when they ask for it, or say "push to main" or "publish directly".
  - Either way the check must pass first, so a design change that isn't on every dealer never reaches `main`. Never force-push.
- **Someone without write access** sends for review, as in `.nib`.
- **Only two files build a site.** Cloudflare watches `site/<site>/release`, which publishes the site when it changes on `main`, and
  `site/<site>/preview`, which builds a branch's preview. The send writes them for the sites the branch changes, never you: for a design change,
  all of them. So saving builds nothing, and builds are limited (`.knowledge/hosting.md`).
- **Preview links only on request** (`.nib/AGENTS.md`). The send with `--preview` waits for them; Cloudflare builds them one after another:
  about a minute a site, starting up to four minutes after the send, eight at most. Run it in the background when your agent can, or give it
  ten minutes; running it again goes on waiting and builds nothing new.
- **Give only the links the send prints.** After `SENT <pull request>` comes one line per site the branch changes:

  | It prints | Do |
  |---|---|
  | `PREVIEW <site> <link>` | Give the link: it was opened and works |
  | `PREVIEW FAILED <site>` | Say in one line that the changes are sent but this website's preview couldn't be made, and that the websites' admin must look |
  | `PREVIEW LATE <site>` | Run the send again, in the background. Late twice: as for `FAILED` |

  Name the dealer of each link; for a design change on many dealers give one or two links and say it is on all of them.
- **After "publish"**, name only the changed websites and their addresses. Then wait until each one's build is done:
  `gh api repos/Toyota-Centralasia/Dealer-Websites/commits/main/check-runs --jq '.check_runs[] | [.name, .status, .conclusion] | @tsv'`
  (`Workers Builds: tca-dealer-<site>`). When one failed, that website still shows its old version, and stays so until it is built again: say in one
  line that it isn't live yet and that the websites' admin must retry it.
- **The address to give** is "Published at" in the table above.
- **Forms are real everywhere,** previews included: they reach Tickets. Never send one unless the person asks.
- **`routes` in a `wrangler.jsonc` moves an address:** the next build takes it from whatever serves it now. Change it only for a launch, when an
  admin asks.
- **An address that changes or goes** gets a line in every site's `static/_redirects` (301), above the lines with `*` or `:page`. A
  folder's main page has `url: <folder>.html` in its front matter; without it the redirects loop, and the check refuses it.
- Setting up, launching and rolling back a site: `.knowledge/hosting.md`. Only when an admin asks.

## Pages

The host builds the pages with Hugo when it publishes; the built pages are not in the repo (see `.nib/AGENTS.md`, rule 1). Every dealer has them all.

| Page | What it is |
|---|---|
| `content/_index.<language>.html` | Home: banner, popular models, test drive, about and branches, offers, reviews |
| `content/models/_index.<language>.html` | Models: the finder, bestsellers, every model as a card |
| `content/models/` | One page per VOLTS model and language, made by `_content.gotmpl` and drawn by `layouts/_partials/pages/model.html` with the labels and spec rows in `data/<language>/model.json` |
| `content/promotions.<language>.html` | Promotions: banner, offers, feedback form |
| `content/service.<language>.html` | Service: services, warranty, parts, booking |
| `content/about.<language>.html` | About the dealer: history, the way to a Toyota, team, why us |
| `content/contacts.<language>.html` | Contacts: branches, questions, support form |
| `content/legal-information.<language>.html` | Legal information |
| `content/404.<language>.html` | "Page not found" |
| `layouts/all.html`, `layouts/_partials/head.html` | On every page: the frame and the `<head>` |

In a page's front matter: `title` and `description` (from which its search and share tags and its line in `sitemap.xml` are built), `darkNav: true` for a
page without a picture behind the navigation, `noindex: true` to keep it out of search engines, `draft: true` to keep it off the site (the
preview still shows it).

## Templates

Starters, one per kind of page, made and kept by the agent (see `.nib/AGENTS.md`, Page rules).
The pages are the patterns for every kind of section (banners, cards, forms, sliders): copy a
section from a page of the same site, with its classes. A section the dealers don't have yet may be on the national or main websites
(`Toyota-Centralasia/TCA-Website`): take its HTML, styles and behaviour from there before making a new one.

| Template | For |
|---|---|
| `templates/page.html` | A plain page: an intro section and a content section |

Copy it into `content/` once per language, in every site. A menu or footer link to a new page only when asked: it is one change, in `hugo.toml`, with its
name in each `i18n` file, in every site.

## Components

**As few as on the TCA websites:** what every page shares, and what reads live data. Everything else is written in the pages, so that any section can
change by itself. Don't make a component or a shortcode of a section.

| Component | File | Its content |
|---|---|---|
| Navigation | `layouts/_partials/navigation.html`, its bar `nav-bar.html` | The `main` menu in `hugo.toml`. An entry with `parent` goes in a dropdown under it; `params.live = "models"` fills its dropdown from VOLTS. The bar is drawn twice: over the banner, and as the white header that slides in while scrolling up |
| Language switcher | `layouts/_partials/languages.html` | The site's languages, with `site/flags/<language>.avif` from the dealer's media folder |
| Footer | `layouts/_partials/footer.html` | The `footer` menu (`params.columns` splits it), the `legal` menu, `[params.footer]`, `[[params.social]]` links, texts from `i18n`; phones and addresses from Identity |
| Toyota button | `class="btn"` (outline: `btn btn--outline`) | Styles in `site.css`; `btn--squeeze` keeps the phone size until 1024px. `site.js` adds the light that runs round its edge and the spinner (`setBusy`). As a link or a button; `data-dialog="contact-us"`, `"consultation"`, `"test-drive"` or `"service-booking"` makes it open that Tickets form in the form dialog (`layouts/_partials/dialogs.html`). Its `data-subject` tells staff what was pressed, in Russian in every language; `site.js` adds the website and page. A part or accessory also has `data-payload='{"generalTicketType":"PartInquiry"}'` |
| Finance calculator | `layouts/_partials/finance-calculator.html`, on every model page | Texts, models, trims and banks in `data/<language>/calculator.json`; rate sheets in `data/rates.json` by model name; each trim's price comes from VOLTS by `voltsTrimCode` |
| Live data in a page | Shortcodes: `{{< model-lineup >}}`, `{{< model-bestsellers "land-cruiser-300" "rav4-hev" >}}`, `{{< model-finder >}}`, `{{< model-grid >}}`, `{{< model-link "rav4-hev" >}}`, `{{< branches >}}`, `{{< branch "phone" >}}` | VOLTS and Identity; labels in `data/<language>/models.json` and `branches.json` |

In `site.js`, for any page (read the comment above each):

| Piece | Use |
|---|---|
| `openDialog`, `closeDialog` | A `.dialog` fades and zooms in and out, holds the page still, keeps the keyboard inside and gives the focus back. A button with `data-open="<dialog id>"` opens one |
| `carousel(view, options)` | The one engine for everything that swipes; its physics are Embla's. `[data-swipe="md"]`: one item at a time on phones, with dots. `[data-paged]` and `[data-lineup]`: arrows and a dot per stop. `[data-hero]`: a fading banner with a story bar. `[data-promo-hero]`: the promotions banner. `[data-reviews]`: an endless row, the middle one larger, that moves by itself |
| `[data-album]` | Photos in a dialog: the section lists them, a `[data-photo="3"]` button opens that one |
| `[data-viewer]` | Photos the arrows cross-fade, beside a card (promotions) |
| `[data-drive]` | `{{< model-drive >}}` (models banner): every model's VOLTS side photo (the eighth showcase photo of its cheapest trim) driving right to left in an endless row, the wheels turning. Drawn to scale from VOLTS's length; `data/drive.json` gives, by model, its photo's wheels (`x y r` in pixels) and the car's length in the photo (`span`). When VOLTS gets a new photo, measure them again (a model missing there drives at its photo's size with still wheels) |
| `[data-faces]`, `[data-timeline]`, `[data-faq]` | Tabs of people, the history, the questions |
| Map (component) | CARTO tiles with the branch's pin (`[data-branches]` changes the branch) |

Smaller pieces: `{{< icon "arrow-left" >}}` (an icon from `layouts/_partials/icons/`), `{{< social >}}` (social links over a banner; `{{< social "dark" >}}` on a light one),
`{{< toyota-mark >}}` (the emblem), and a Tickets form written into a page:
`<div class="form-embed" data-form="inquiry.json" data-source-form="dealer...." data-subject="..."><div class="form-slot"></div><button class="btn" type="button" data-form-submit disabled><span>...</span></button></div>`.

## Media folders and sizes

| Folder | Use | Command options |
|---|---|---|
| `<page>` | Photos in a page | (default: at most 1600 wide) |
| `home/hero`, banners | Wide banners, and a tall `-mobile` one of each | `--width 1920`; `--width 780` |
| `site` | Logo, flags, icons, share images | `--width 1200` |

## Words people use

Words people say that don't appear on the site, and where they point (see `.nib/organize.md`).

| They say | It is |
|---|---|
| RM, Royal, Tashkent City, Qushbegi | `royal-motors` |
| A Auto, AA | `a-auto` |
| Otto, Samarkand | `otto-motors` |
| Taj, TAJ Motors, TM Tajikistan, Dushanbe, Khujand | `taj-motors` |
| BYY, Beyik Yüpek Yoly, Beýik Ýüpek Ýoly | `byy` |
| GU, Garagum Ulag | `gu` |
| All dealers, the dealers, every site | Every folder in `site/` |
| Header, menu, nav | Navigation: entries in `hugo.toml`, names in `i18n/<language>.toml`, in every site |
| Footer links, social links, email, copyright | Footer: `hugo.toml`, texts in `i18n/<language>.toml` |
| Page title in the browser tab, text in search results and shared links | The `title` and `description` at the top of the page's file |
| Colours, fonts, corners, shadow | `static/site.css`, the `:root` tokens first, in every site |
| Models, trims, colours, prices, specs, phones, addresses, opening hours | VOLTS and Identity, not the pages ("Design it, don't touch the data" above): say it is changed there |
| Home banners, hero slides | `content/_index.<language>.html`, `[data-hero]` |
| Calculator, credit calculator | Finance calculator (model pages, `#prices`) |
| Support page | `contacts` |
