# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Versions before 1.0.0 were incremental updates; dates are when each one went
live on GitHub Pages.

## [Unreleased]

### Changed

- Dark mode has a darker background, so skill colors are easier to read. The
  red buttons and the HTML box's brackets are clearer too.
- The HTML box gets a red border while you're typing in it.

### Fixed

- The preview shrank to the width of its text when a chapter only had short
  lines, and stopped growing on very wide screens. It now always fills its box.
- Loading a chapter saved as a full web page could shrink or restyle the whole
  app, because the chapter's own styles applied to it. The preview now ignores
  them. The HTML you copy or download is unchanged.
- Clicking a line in the preview could edit a different line of the HTML, in
  chapters saved as a full web page or wrapped in a tag like `<blockquote>`.
- The preview couldn't be scrolled directly, only by scrolling the HTML. Both
  boxes now scroll, and each follows the other, so the HTML box's label no
  longer says "Scroll here". The preview scrolls with the keyboard too.
- Clicking a line could slide the preview away from its menu, or make the whole
  page jump on phones. The line now stays where you clicked it.
- The "Anatomy of a skill check" diagram in the Guide was cut off on phones,
  with labels on top of each other.
- The preview text sat almost against the edge of its box.
- The HTML box had a pale outline around it in dark mode.
- Chapters saved with Windows line endings didn't get any colors.
- After typing in the HTML box, the first click on a line in the preview did
  nothing.

## [1.1.0] - 2026-12-04

### Changed

- On screens narrower than 1080px, the first-visit tips are numbered
  circles on the buttons with a list of notes, instead of arrows.

### Fixed

- The workspace was squeezed into one screen on phones, leaving the HTML
  and preview boxes a few lines tall. The page now scrolls and both boxes
  get a usable height; the header and toolbar are more compact.
- The first-visit tips piled on top of each other on phones and tablets.

## [1.0.0] - 2026-12-04

First full release: the formatter explains lines it couldn't color, works
with plain text, has a rewritten Guide and first-visit tips, and keeps your
work safer with undo, restore and save times.

### Added

- Lines that look like skill checks but weren't colored get a red bar in the
  preview; hovering one says what's likely wrong (e.g. "Did you mean
  LOGIC?", `<b>` instead of `<strong>`, a missing bracket).
- "Did you mean …?" suggestions in the line menu, shown in the skill's color;
  click one to fix the label.
- Misspelt skill names get a red squiggly underline in the HTML box.
- Flags for labels edited after coloring (e.g. VOLITION → VOLTION) and for
  checks colored opposite to what their bracket says. The bracket text is
  never rewritten.
- "N lines to check" button that steps through flagged lines, opening the
  line menu with the explanation and a "Next line to check" button.
- "Not a check, ignore it" in the line menu to stop a line being flagged
  (remembered until that line is edited).
- Difficulty dropdown in the line menu with the game's nine tiers (Trivial to
  Impossible, with their target numbers).
- Plain text support (best effort): each line becomes a paragraph, and a
  known skill or bench name in ALL CAPS at the start of a line, followed by
  its bracket or a dash, is bolded and colored. `**VOLITION**` counts as bold.
- Check lines typed or fixed by hand in the HTML box are colored when you
  click out of it (undoable).
- Undo for line menu changes (button, or Ctrl/Cmd+Z outside the HTML box).
- "Restore previous work" on the homepage after Start over, showing when that
  work was last edited.
- "Saved today at 9:41 PM" in the workspace toolbar, showing when the work was
  last changed.
- A "Replace your previous work?" popup before Try a sample, dropping,
  choosing or pasting a file would replace work you could still restore.
- Download .html button, and Ctrl/Cmd+Shift+C to copy.
- First-visit tips over the workspace: scribbled notes with arrows pointing
  at the toolbar, the save time, the HTML box, the clickable preview, an open
  line menu and the Ko-fi button. The `?` button shows them again.
- "Anatomy of a skill check" in the Guide: one check line in its real colors
  with every piece labelled and each space marked.
- The Guide has its own URL (`#/guide`), so refresh and Back work.
- Keyboard support: Escape and arrow keys in the line menu, Enter/Space on the
  upload box.
- The homepage and Guide note that plain text might be buggy.
- Version number and a "What's new" link to this changelog in the footer.

### Changed

- `Critical Failure` is now colored red, like `Critical Success` is green.
  Picking Success or Failure in the line menu keeps "Critical".
- Picking a skill, result, difficulty or bench voice from the line menu adds
  the em dash after the label and bracket if it's missing, and turns a
  hyphen or en dash there into one. Remove formatting leaves the line as is.
- Picking Success/Failure on a line with no bracket, or no difficulty, adds
  `[Medium: …]` instead of doing nothing.
- Picking a skill (or a "Did you mean …?" suggestion) also colors the line's
  `[Easy: Success]` bracket, not just the name.
- Rewrote the Guide for non-technical writers: short bulleted sections,
  "You type / Shows up as" examples, a difficulty table, steps for getting it
  onto AO3, and HTML details in a "For HTML folks" section. It notes that
  Kim's bench isn't canon and links the fic it's from.
- The sample has a misspelt skill (`HALF-LIHGT`) to show a line to check.
- The autosave badge says your work is kept in this browser's local storage
  only and never uploaded.
- `npm run format` (the CLI) runs the same pipeline as the web app: plain
  text gets paragraphs and typographic entities become real characters.

### Fixed

- Dropping a Word file showed garbage; it now says to paste the text instead.
- A failed sample load did nothing; it now says so.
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

- Light/dark toggle in the header. Follows your OS until you pick one.
- Your HTML autosaves in this browser, so a refresh or closed tab no longer
  loses work.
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

- Reworked touch-up flow: click a line in the preview to set its skill or
  check result.

## [0.2.0] - 2026-06-22

### Added

- Comment preview with a rich-text editor and HTML paste detection.

### Fixed

- CSS that broke the AO3 preview, and stray `<br>` handling.

## [0.1.0] - 2026-06-21

### Added

- First release: chapter formatter and AO3 local previewer.

[unreleased]: https://github.com/ninineen/disco-elysium-css-formatter/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/ninineen/disco-elysium-css-formatter/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ninineen/disco-elysium-css-formatter/releases/tag/v1.0.0
