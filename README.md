# Disco Elysium CSS Formatter

A browser tool (+ CLI) that marks up Disco Elysium–style skill checks with the `ao3-adaptive-disco-elysium-workskin` CSS classes, for AO3 fic authors. Drop in a chapter's HTML, skill checks get auto-colored, copy the result back out. All client-side, nothing is ever uploaded anywhere.

## Use it online

### [Launch the Disco Elysium CSS Formatter](https://ninineen.github.io/disco-elysium-css-formatter/)

No installation needed. It runs entirely in your browser, and your chapter text is never uploaded.

### What it does

- **Colors skill checks automatically.** `VOLITION [Easy: Success] — Just say it.` gets the skill's color and a green or red check, matching the workskin. Critical Success and Critical Failure count too
- **Tells you what's wrong.** Lines that look like checks but didn't get colored get a red bar, with the reason when you hover ("Did you mean VOLITION?", missing bracket, wrong bold tag…). The **lines to check** button steps through them
- **Fix any line by clicking it.** Pick the skill, Success or Failure, and the difficulty (Trivial to Impossible) from a menu. The em dash is added for you
- **Kim's bench voices** (`THE LIEUTENANT`, `THE PARTNER`, `THE BOY`) with free-form rulings, plus `ANCIENT REPTILIAN BRAIN` and `LIMBIC SYSTEM`, which need no bracket
- **HTML from other editors works.** Files from Obsidian, Google Docs, Scrivener or Word are cleaned up before coloring. Your bold, italics, links, lists and so on are kept; the editor's own classes, colors and fonts are removed
- **Plain text works too** (best effort): skill names in ALL CAPS at the start of a line are bolded and colored, and `**bold**` counts
- **Your work is kept safe-ish.** It autosaves to your browser's local storage (never uploaded), shows when it was last saved, has Undo, and can restore your work after "Start over". Still keep a copy somewhere else
- **Copy or download** the AO3-ready HTML when you're done

New to it? The **[Guide](https://ninineen.github.io/disco-elysium-css-formatter/#/guide)** walks through how to write checks, with an anatomy of a skill check, and the app shows quick tips the first time you open the workspace.

See the [changelog](CHANGELOG.md) for what changed in each version.

This repo also holds the HTML-formatted chapters of *Unprofessional Conduct in the 41st*, my own Disco Elysium fanfic on AO3, which is what this tool was originally built to format. The chapter text itself is not a template and isn't free to reuse. See [License](#license).

---

## Connect with me

**Support my work:** [Buy me a coffee on Ko-fi](https://ko-fi.com/ninineen)

I make AO3 skins, stream on Twitch, and post fandom content across socials. Find me here:

<p align="left">
  <a href="https://archiveofourown.org/users/ninineen/profile" target="_blank"><img src="https://img.shields.io/badge/AO3-990000?style=flat-square&logo=archiveofourown&logoColor=white" alt="AO3"></a>
  <a href="https://twitch.tv/ninineen" target="_blank"><img src="https://img.shields.io/badge/Twitch-9146FF?style=flat-square&logo=twitch&logoColor=white" alt="Twitch"></a>
  <a href="https://bsky.app/profile/ninineen.bsky.social" target="_blank"><img src="https://img.shields.io/badge/Bluesky-0285FF?style=flat-square&logo=bluesky&logoColor=white" alt="Bluesky"></a>
  <a href="https://ko-fi.com/ninineen" target="_blank"><img src="https://img.shields.io/badge/Ko--fi-F16061?style=flat-square&logo=kofi&logoColor=white" alt="Ko-fi"></a>
  <a href="https://discord.gg/ninineen" target="_blank"><img src="https://img.shields.io/badge/Discord-5865F2?style=flat-square&logo=discord&logoColor=white" alt="Discord"></a>
</p>

---

## Usage

> **Run all commands from WSL**, not Windows. `ts-node` and the app's dependencies are installed in the WSL environment: Open a terminal in Ubuntu and `cd` to the project root before running anything.

### Run the web app

**[Use it online](https://ninineen.github.io/disco-elysium-css-formatter/)**: no install needed, runs entirely in your browser, nothing is ever uploaded anywhere.

Or run it locally:

```bash
npm run dev
# http://localhost:5173
```

Drop your chapter's HTML in (or paste it, or plain text), skill checks get auto-colored, click any line in the preview to set its skill, result or difficulty by hand, then copy or download the result.

### Format a chapter from the CLI

Transforms a chapter file and writes a `.formatted` copy alongside it, wrapping skill-check lines in the correct `de-convo` / `de-skill` / `de-check` spans. It runs the same pipeline as the web app: HTML from other editors is cleaned up, plain text gets paragraphs, typographic entities like `&rsquo;` become real characters, then every line is colored.

```bash
npm --prefix app install  # once
npm run format -- chapters/ch2.html
# Writes chapters/ch2.formatted.html
```

### Run tests

```bash
npm test
```

Unit tests for the parser, the line menu edits and the save-time wording live next to the code in `app/src/core/*.test.ts`, plus the CLI tests in `scripts/`.

`npm run check` runs those, the app's type check and the browser tests in `e2e/`. The browser tests need Chromium and Firefox once: `npx playwright install chromium firefox`. On a Mac it also compares the pages with the pictures in `e2e/visual.spec.ts-snapshots/`; other systems skip that. After a change that's meant to look different, run `npm run test:visual:update` to retake them.

### Build / deploy to GitHub Pages

Builds the web app into `build/`, publishes it, then releases the version.

```bash
npm run build
npm run deploy
```

After publishing, `npm run deploy` runs `npm run release`, which:

- reads the version from `app/package.json` (the one shown in the footer)
- takes that version's section from `CHANGELOG.md` as the release notes, and stops if there isn't one
- tags the commit `v<version>` and pushes the tag (it won't tag uncommitted changes)
- creates the GitHub release with those notes if the [GitHub CLI](https://cli.github.com/) is installed and logged in, otherwise prints a link to make it on the website

Already-made tags and releases are skipped, so it's safe to run again. To see what it would do without changing anything:

```bash
npm run release:dry
```

**To release a new version:** bump `version` in both `package.json` files, move the changes from `## [Unreleased]` in `CHANGELOG.md` into a new `## [x.y.z] - date` section (and add its link at the bottom), commit, then `npm run deploy`.

---

## Read it on AO3

**[Read *Unprofessional Conduct in the 41st* on AO3](https://archiveofourown.org/works/84782906/chapters/229473821)**

---

## License

All rights reserved. © NiniNeen.

This is my original fanwork. The text of these chapters is **not** licensed for reuse, redistribution, adaptation, or republication anywhere, in whole or in part. Please do not copy, repost, or scrape this work. Not affiliated with ZA/UM.
