# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Versions before 1.0.0 were incremental updates. The dates are when each one
went live on GitHub Pages.

## [Unreleased]

## [1.2.1] - 2027-01-01

### Fixed

- Skill checks lost their colors when a chapter from another editor was pasted
  into the HTML box, or when you opened work saved by an older version. It's now
  cleaned up and colored the same way as a file you load.
- The HTML box, Copy and Download never keep the parts of a full web page that
  AO3 doesn't take, like the `<head>` and its styles.

## [1.2.0] - 2027-01-01

### Added

- You can use HTML from other editors, like Obsidian, Google Docs, Scrivener or
  Word. It gets cleaned up first, so skill checks are colored even if the file
  came with its own classes and styles. Bold, italics, underline,
  strikethrough, centering, headings, lists, links and images are kept. Text
  colors, fonts and classes that aren't from the workskin are removed.
- More ways of writing a check get colored: a colon after the name, the name in
  Title Case or italics, the bracket inside the bold, a sub-skill like `(Sight)`
  outside the bold, and several checks in one paragraph separated by `<br>`.

### Changed

- Dark mode has a darker background, so skill colors are easier to read. The
  red buttons and the HTML box's brackets are clearer too.
- The HTML box gets a red border while you're typing in it.

### Fixed

- The preview shrank to fit its text when a chapter only had short lines, and
  stopped growing on very wide screens. Now it always fills its box.
- Loading a chapter saved as a full web page could shrink or restyle the whole
  app, because the app picked up the chapter's own styles. The preview ignores
  them now.
- Clicking a line in the preview could edit a different line of the HTML, in
  chapters saved as a full web page or wrapped in a tag like `<blockquote>`.
- You could only scroll the preview by scrolling the HTML. Now you can scroll
  either box and the other follows, so the HTML box's label no longer says
  "Scroll here". You can scroll the preview with the keyboard too.
- Clicking a line could slide the preview away from its menu, or make the whole
  page jump on phones. Now the line stays where you clicked it.
- The "Anatomy of a skill check" diagram in the Guide was cut off on phones,
  with labels on top of each other.
- The preview text sat almost against the edge of its box.
- The HTML box had a pale outline around it in dark mode.
- Chapters saved with Windows line endings didn't get any colors.
- After typing in the HTML box, the first click on a line in the preview did
  nothing.

## [1.1.0] - 2026-12-04

### Changed

- On screens narrower than 1080px, the first-visit tips now use numbered
  circles on the buttons and a list of notes instead of arrows.

### Fixed

- On phones the whole workspace was squeezed into one screen, so the HTML and
  preview boxes were only a few lines tall. Now the page scrolls and both boxes
  are tall enough to use. The header and toolbar take up less space too.
- The first-visit tips piled on top of each other on phones and tablets.

## [1.0.0] - 2026-12-04

First full release. The formatter now tells you why it couldn't color a line,
and it works with plain text. I rewrote the Guide and added tips for your first
visit. You can also undo changes, restore earlier work and see when it was last
saved.

### Added

- Lines that look like skill checks but weren't colored get a red bar in the
  preview. Hover over one to see what's probably wrong, like "Did you mean
  LOGIC?", `<b>` instead of `<strong>`, or a missing bracket.
- The line menu has "Did you mean …?" suggestions in the skill's color. Click
  one to fix the label.
- Misspelt skill names get a red squiggly underline in the HTML box.
- A line also gets flagged if you edit its label after it was colored (like
  VOLITION to VOLTION), or if its color is the opposite of what its bracket
  says. The formatter never rewrites the bracket text.
- An "N lines to check" button takes you through the flagged lines. It opens
  the line menu on each one with the explanation and a "Next line to check"
  button.
- Pick "Not a check, ignore it" in the line menu to stop a line being flagged.
  It stays ignored until you edit that line.
- The line menu has a difficulty dropdown with the game's nine tiers, from
  Trivial to Impossible, and their target numbers.
- You can use plain text, though it's best effort. Each line becomes a
  paragraph. If a line starts with a known skill or bench name in ALL CAPS and
  then a bracket or a dash, the name gets bolded and colored. `**VOLITION**`
  counts as bold.
- If you type or fix a check line in the HTML box, it gets colored when you
  click out of the box. You can undo that.
- You can undo line menu changes with the button, or with Ctrl/Cmd+Z outside
  the HTML box.
- After Start over, the homepage has a "Restore previous work" option that says
  when you last edited that work.
- The workspace toolbar shows when your work last changed, like "Saved today at
  9:41 PM".
- A "Replace your previous work?" popup comes up if you try a sample, or drop,
  choose or paste a file, while there's still work you could restore.
- There's a Download .html button, and Ctrl/Cmd+Shift+C copies.
- On your first visit, scribbled notes with arrows point at the toolbar, the
  save time, the HTML box, the clickable preview, an open line menu and the
  Ko-fi button. The `?` button shows them again.
- The Guide has an "Anatomy of a skill check" diagram. It shows one check line
  in its real colors, with every piece labelled and each space marked.
- The Guide has its own URL (`#/guide`), so refresh and Back work.
- Escape and the arrow keys work in the line menu, and Enter/Space works on the
  upload box.
- The homepage and Guide warn that plain text might be buggy.
- The footer shows the version number and a "What's new" link to this
  changelog.

### Changed

- `Critical Failure` is now red, the same way `Critical Success` is green.
  Picking Success or Failure in the line menu keeps "Critical".
- When you pick a skill, result, difficulty or bench voice from the line menu,
  it adds the em dash after the label and bracket if it's missing. A hyphen or
  en dash there becomes an em dash. Remove formatting doesn't touch the dash.
- Picking Success/Failure on a line with no bracket, or no difficulty, adds
  `[Medium: …]` instead of doing nothing.
- Picking a skill (or a "Did you mean …?" suggestion) also colors the line's
  `[Easy: Success]` bracket, not just the name.
- I rewrote the Guide for non-technical writers. It has short bulleted
  sections, "You type / Shows up as" examples, a difficulty table and steps for
  getting your chapter onto AO3. The HTML details are in a "For HTML folks"
  section. It also says Kim's bench isn't canon and links the fic it's from.
- The sample has a misspelt skill (`HALF-LIHGT`) to show a line to check.
- The autosave badge says your work is only kept in this browser's local
  storage and never uploaded.
- `npm run format` (the CLI) now does the same steps as the web app, so plain
  text gets paragraphs and typographic entities become real characters.

### Fixed

- Dropping a Word file showed garbage. Now it tells you to paste the text
  instead.
- If the sample failed to load, nothing happened. Now it tells you.
- `npm run format` crashed with `ERR_REQUIRE_ESM`.
- Picking a bench voice on an uncolored line left its [ruling] uncolored.
- A line you used Remove formatting or "Not a check" on got colored again
  when you clicked out of the HTML box.
- The theme toggle was larger than the other header buttons.
- The upload box was hidden below the fold on shorter screens.
- The AO3 guide link and pane scrollbars were hard to see in dark mode.
- The parser compared dashes against garbled characters (no visible effect).

## [0.5.0] - 2026-12-03

### Added

- Light/dark toggle in the header. It follows your OS until you pick one.
- Your HTML autosaves in this browser, so you don't lose work if you refresh or
  close the tab.
- `ANCIENT REPTILIAN BRAIN` and `LIMBIC SYSTEM` lines are colored without a
  check bracket, since they don't roll checks. `THE LIMBIC SYSTEM` and
  `REPTILIAN BRAIN` are accepted as spellings.

### Fixed

- The HTML box was unreadable in Firefox dark mode while typing.
- Footer links stayed dark on the dark footer.

## [0.4.0] - 2026-10-25

### Added

- Kim's bench voices (`THE LIEUTENANT`, `THE PARTNER`, `THE BOY`) with
  free-form rulings.

## [0.3.0] - 2026-07-12

### Added

- Variant spellings of skill names are accepted.
- Homepage badges for "works best on desktop" and the data-loss warning.

### Changed

- Touching up a line works differently now. Click it in the preview to set its
  skill or check result.

## [0.2.0] - 2026-06-22

### Added

- Comment preview with a rich-text editor and HTML paste detection.

### Fixed

- CSS that broke the AO3 preview, and stray `<br>` handling.

## [0.1.0] - 2026-06-21

### Added

- First release, with the chapter formatter and a local AO3 previewer.

[unreleased]: https://github.com/ninineen/disco-elysium-css-formatter/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/ninineen/disco-elysium-css-formatter/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/ninineen/disco-elysium-css-formatter/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/ninineen/disco-elysium-css-formatter/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ninineen/disco-elysium-css-formatter/releases/tag/v1.0.0
