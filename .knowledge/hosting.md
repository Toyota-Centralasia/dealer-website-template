# Hosting: setting up, launching and rolling back

**State: active · 2026-12-10.** Royal Motors and A-Auto are connected and published at https://royal-motors.toyota-centralasia.com and https://a-auto.toyota-centralasia.com; Otto Motors, Taj Motors, BYY and GU are not connected yet. The same way as the TCA websites' four Workers, which are live
(`Toyota-Centralasia/TCA-Website`, `.knowledge/hosting.md`). For an admin with access to Toyota Central Asia's Cloudflare account and this repo.

## How it works

- One Worker per dealer, `tca-dealer-<site>`.
- Cloudflare builds only the Workers whose watch path matches a pushed file. Builds are limited on the account (minutes a month), so each Worker
  watches one file in its folder, not the folder (since 2026-12-02):

  | Settings, Build | Watch path (include) | Written by the send | Builds |
  |---|---|---|---|
  | Build watch paths (production, `main`) | `site/<site>/release` | On every branch that changes the site, once, so any merge publishes it | The live site, when a merge brings a new value |
  | Previews Base, build watch paths | `site/<site>/preview` | Only with `--preview`, when the person asks for a link; `--done` takes it out, so it never reaches `main` | A preview of the branch |

  So saving, pushing and bringing the latest `main` into a branch build nothing. `preview` stays off `main` because every branch brings `main`
  in: a value there would build a preview of every open branch. Taking it out with `--done` costs one preview build, only on a branch that
  had a preview. Each file holds the time it was written, in milliseconds; a conflict on one is resolved by the send with a new time. A design
  change is in every site's folder, so it writes, and builds, them all.
- **A change that doesn't write `release` is not published,** even when merged: a developer's change too. Write the current time into the
  site's `release` in the same pull request (`node -e "console.log(Date.now())" > site/<site>/release`). The check refuses a site without it.
- Cloudflare ignores the watch paths for a push of 20 or more commits or 3,000 or more files, and then builds every Worker. So the send names
  only the sites that differ from `main`.
- `wrangler deploy` runs `build.command` (Hugo) itself, so Cloudflare's own build command stays empty.

## Royal Motors, as found on 2026-11-25

- Its first Worker was called `dealer-websites`; publishing and a preview worked there. It was replaced the same day by one called
  `tca-dealer-royal-motors`. A Worker must have the name in its `wrangler.jsonc`, or the send looks for a build and a link that don't exist and
  prints `PREVIEW LATE`.
- A Worker can't be renamed here once it is connected, and a new one shows "Hello world" at its address until its first build from `main`.
- Its address was added in Cloudflare, not through `routes` in `wrangler.jsonc`.
- Builds run one at a time on the account: four previews took seven minutes from the send, the first starting after four.

## Set up (once per site)

The files must be on `main` first: without `wrangler.jsonc` in the root directory Cloudflare proposes its own settings.

1. GitHub, the Cloudflare app's settings in the organization: give it access to `Dealer-Websites`, if it only has selected repos.
2. Cloudflare, Workers & Pages, Create application, GitHub, `Toyota-Centralasia/Dealer-Websites`:

   | Field | Value |
   |---|---|
   | Project name | `tca-dealer-<site>` (the same as `name` in its `wrangler.jsonc`) |
   | Build command | Empty |
   | Deploy command | `npx wrangler deploy` |
   | Preview command | `npx wrangler preview` |
   | Enable Preview builds | On |
   | Protect with Cloudflare Access | Off (on, people need a sign-in to open a preview link) |
   | Advanced settings, Path | `site/<site>` (the root directory) |
   | API token | One that already publishes to an address of this zone; a new one if it is refused |
   | Variable name, value | `HUGO_VERSION`, `0.170.1` (Cloudflare's own default is too old: the sites need 0.158). Not encrypted |

   After the first build, in the Worker's Settings, Build: production branch `main`; build watch
   paths, include `site/<site>/release` in place of `*`; build cache on.

   **Then the Path and watch path for previews, in Settings, Build, Previews Base:** the same Path, and include `site/<site>/preview`. They
   are separate from the ones above and start as Path `/` and watch path `*`: the site then builds on every branch, and fails. A preview keeps the settings it was made with: after a change, use a new branch.
3. Deploy. Open `https://tca-dealer-<site>.oasis-9c6.workers.dev` and click through it. It has `noindex`. Forms there are real: they reach Tickets.

## Launch one site

`routes` in `wrangler.jsonc` is the launch: `wrangler deploy` takes the address from the Worker that has it, without asking, so a launch is one
merge and nothing is moved by hand. A deploy replaces the Worker's whole list of domains with `routes`. Never merge it before the site has been
seen on its `workers.dev` address.

1. Finish the dealer's list in [status.md](status.md), Before launch.
2. One change with:
   - `wrangler.jsonc`: `"routes": [{ "pattern": "<site>.toyota-centralasia.com", "custom_domain": true }]`;
   - `hugo.toml`: without `noindex` and the comment above it;
   - a share image, `site/share.jpg` with the media command, when it isn't there;
   - `AGENTS.md` and `README.md`: the site's line in the table.
3. Wait for its build. If the build says the address was skipped, add it to the Worker in Cloudflare (Settings, Domains & Routes).
4. Check the home page, a page with its last slash (`/ru/service/`), a page without a language (`/service`), a model page and a form. Give Google
   Search Console the new `sitemap.xml`.

## Roll back

- **A bad change:** Cloudflare, the Worker, Deployments, roll back to the version before; then undo it on `main`, or the next
  publish brings it back. A bad design change is on every dealer: roll back each Worker.
- **The launch itself:** take the address off the Worker in Cloudflare, and `routes` out of `wrangler.jsonc`, or the next build takes it back.

## When a build fails

The site keeps its old version. The cause is usually VOLTS or Identity not answering: retry the build in Cloudflare. It isn't retried by itself, and
the next change builds it only if it changes that site's `release` file.
