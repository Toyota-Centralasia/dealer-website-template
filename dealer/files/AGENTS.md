# Toyota dealer website: content

This repo holds one Toyota dealer's website content. The design comes from `.dealer-website-template`.

@.nib/AGENTS.md
@.dealer-website-template/dealer/AGENTS.md

## First, every session and every request

1. Run `node .dealer-website-template/scripts/sync.mjs` from this folder at the start of every prompt. If `.dealer-website-template`
   is missing, first run `git clone https://github.com/Toyota-Centralasia/dealer-website-template .dealer-website-template`.
   Claude Code does both by itself through `.claude/settings.json`.
2. Read `.nib/AGENTS.md` and `.dealer-website-template/dealer/AGENTS.md`, and follow them.
