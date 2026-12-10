# Toyota dealer websites

One website per official Toyota dealer in Central Asia, all with the same design. You change them by asking your AI agent in
plain words (Claude, Codex, Kimi, Cursor or any agent that works with files on your computer).

| Dealer | Country | Address after launch | Published at, for now | Languages |
|---|---|---|---|---|
| Toyota Royal Motors | Uzbekistan | https://royal-motors.toyota-centralasia.com | The same | Uzbek, Russian |
| Toyota A-Auto | Uzbekistan | https://a-auto.toyota-centralasia.com | The same | Uzbek, Russian |
| Toyota Otto Motors | Uzbekistan | https://otto-motors.toyota-centralasia.com | The same | Uzbek, Russian |
| Toyota Taj Motors | Tajikistan | https://taj-motors.toyota-centralasia.com | The same | Russian, Tajik |
| Toyota Beyik Yüpek Yoly | Turkmenistan | https://byy.toyota-centralasia.com | The same | Russian, Turkmen |
| Toyota Garagum Ulag | Turkmenistan | https://gu.toyota-centralasia.com | The same | Russian, Turkmen |

## Start here (once per computer)

Copy this and give it to your agent:

```text
Set up https://github.com/Toyota-Centralasia/Dealer-Websites on this computer so I can edit it by asking you.
Follow https://raw.githubusercontent.com/ShiftSoftware/.nib/main/setup.md step by step.
I'm not technical: do every step yourself and keep each message to me to one short line.
```

If you have no access, ask the websites' admin to add your GitHub account.

## Making changes

1. Open this folder in your agent and say what you want.
   - **A change of design or pages** ("make the buttons rounder", "add a news page") is made on every dealer's website by itself.
   - **A dealer's own texts, photos or offers**: say which dealer. If you don't, the agent asks.
2. Attach pictures or files when you have them.
3. The agent shows you the change on your computer and asks if you're done.
4. Ask for a preview link only when you want to share a change or open it on another device. Each one is a build, and builds are limited.
5. Say publish when it looks right. If your account has write access, it is published at once, by merging or straight to `main`;
   otherwise the team reviews and publishes it.

## For admins

General rules: [.nib](https://github.com/ShiftSoftware/.nib). These sites' rules: [AGENTS.md](AGENTS.md). Status and
decisions: [.knowledge/](.knowledge/README.md). A new dealer: [.knowledge/new-dealer.md](.knowledge/new-dealer.md). Setting up, launching and
rolling back a site: [.knowledge/hosting.md](.knowledge/hosting.md).

| Folder | What it is |
|---|---|
| `site/<site>/` | One dealer's website. The design files are the same in every dealer's folder (`scripts/mirror.mjs` copies them, `scripts/check.mjs` compares them); the words, photos and settings are the dealer's own |
| `scripts/` | The tools agents use; the hooks in [.claude/settings.json](.claude/settings.json) run them |
| `.knowledge/` | Status, decisions, open questions |
| `.nib/`, `temp/` | On your computer only, not in Git |

- Each website is its own Cloudflare Worker, `tca-dealer-<site>`, on Toyota Central Asia's account
  (`site/<site>/wrangler.jsonc`), connected to this repo.
- Each website builds only when one of two files in its folder changes: `release` publishes it from `main`, `preview` builds a branch's
  preview. The send writes them; a change pushed without them builds nothing ([.knowledge/hosting.md](.knowledge/hosting.md)).
- Cloudflare runs one build command, [Hugo](https://gohugo.io), and serves the result. The built pages are not in the repo.
- Models and prices are read from VOLTS, and the dealer's branches from Identity, on every build; forms go to Tickets. If one of these can't be
  read, the build stops and the website stays as it was.
