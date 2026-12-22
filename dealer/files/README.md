# <dealer>: website content

The words and pictures of the <dealer> website, https://<site>.toyota-centralasia.com. The design is the same for every Toyota
dealer in Central Asia and comes from `dealer-website-template`; this repo changes only what the website says and shows.

To change the website, open this folder in your AI agent and ask it, in your own words. The agent follows `AGENTS.md`. When you are done,
it gives you a preview link: send it to your management and to TCA. TCA checks it and publishes the website.

## Start here

You need a GitHub account that the websites' admin has invited to this repo: accept the invitation in your email first. Then open your
AI agent (Claude Code, Codex, Cursor or another) in an empty folder and give it this:

```text
Set up this computer so that I can edit our Toyota dealer website with you. Its content is the GitHub repo
https://github.com/Toyota-Centralasia/dealer-<site>.

1. Install what is missing, with the computer's package manager (winget on Windows, Homebrew on macOS), asking me to allow each
   install when needed: Git, GitHub CLI (gh), Node.js 22 or newer, Hugo extended 0.158 or newer, ffmpeg and Ghostscript.
2. Sign me in to GitHub: gh auth login --web, then gh auth setup-git. Use the account that was invited to the repo.
3. Clone the repo into a folder named repos in my home folder: gh repo clone Toyota-Centralasia/dealer-<site> ~/repos/dealer-<site>
4. In ~/repos/dealer-<site>, clone the design next to the content:
   git clone https://github.com/Toyota-Centralasia/dealer-website-template .dealer-website-template
   then run node .dealer-website-template/scripts/sync.mjs, read the files it names, and follow AGENTS.md from now on.
5. Start the preview (node .dealer-website-template/scripts/preview.mjs) and show me our website.
6. Tell me to open my agent in ~/repos/dealer-<site> from now on, and that I can ask for changes in my own words.
```
