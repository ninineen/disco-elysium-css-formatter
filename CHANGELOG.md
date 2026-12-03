# Changelog

User-facing changes to the formatter, newest first. Dates are when the change
went live on GitHub Pages.

## Unreleased

### Added
- "Restore previous work" on the homepage after you hit Start over.
- Undo for changes made from the preview menu (button, or Ctrl/Cmd+Z outside
  the HTML box).
- Lines that look like skill checks but weren't coloured get a red bar in the
  preview, and hovering one says what's likely wrong (e.g. "LOGIK isn't a
  skill name… Did you mean LOGIC?", `<b>` instead of `<strong>`, missing
  bracket).
- The "Did you mean …?" suggestion is shown in that skill's colour; click it
  to fix the label.
- Editing an already-coloured label (e.g. VOLITION → VOLTION) is flagged too,
  since the colour comes from the class and would otherwise stay put.
- Check lines typed or fixed by hand in the HTML box get coloured when you
  click out of it (undoable).
- "Remove formatting" or "Not a check, ignore it" stops a line being
  flagged (remembered until that line is edited).
- "N lines to check" button steps through them, opening the line menu with
  the explanation and a "Next line to check" button.
- Difficulty dropdown in the line menu with the game's nine tiers (Trivial
  to Impossible, with their target numbers).
- Picking Success/Failure on a line with no bracket, or no difficulty, adds
  `[Medium: …]` instead of doing nothing.
- Download .html button, and Ctrl/Cmd+Shift+C to copy.
- Pasting plain text with no HTML now gives one paragraph per line.
- The Guide has its own URL (`#/guide`), so refresh and Back work.
- Keyboard support: Escape and arrow keys in the line menu, Enter/Space on
  the upload box.
- Misspelt skill names get a red squiggly underline in the HTML box.
- Rewrote the Guide for non-technical writers: short bulleted sections,
  "You type / Shows up as" examples, a difficulty table, steps for getting
  it onto AO3, and HTML details tucked into a "For HTML folks" section.
- The Guide notes that Kim's bench isn't canon and links the fic it's from.
- First time you open the workspace, scribbled tips with arrows point out
  the toolbar, the HTML box and the clickable preview. Click anywhere to
  close; the `?` button at the end of the toolbar shows them again.
- `Critical Failure` is coloured red, like `Critical Success` is green.
- The sample now has a misspelt skill (`HALF-LIHGT`) to show what a line to
  check looks like.
- Try a sample, dropping, choosing or pasting a file all ask first if they
  would replace work you could still restore.
- "Saved today at 9:41 PM" next to the `?` in the workspace, so when you
  come back you can see when the work was last changed. The Restore button
  says when the restorable work was last edited too.
- "Anatomy of a skill check" in the Guide: one check line in its real colors,
  with every piece labelled (name, brackets, difficulty, colon, result, em
  dash) and each space marked.
- A check coloured green whose bracket says Failure (or red saying Success)
  is flagged as a line to check. The bracket text is never rewritten.
- The workspace tips point at the Ko-fi button too.
- The Guide's plain-text section warns that it might be buggy.
- Picking a skill, result, difficulty or bench voice from the line menu
  adds the em dash after the label and bracket if the line is missing it
  (and turns a hyphen or en dash there into one). Remove formatting leaves
  the line as it is.
- The workspace tips also point at the "Saved …" time, with a reminder to
  back up your work somewhere else.
- Plain text works: a known skill or bench name in ALL CAPS at the start of a
  line, followed by its bracket or a dash, is bolded and coloured even
  without `<strong>`. `**VOLITION**` counts as bold too.

### Fixed
- Dropping a Word file showed garbage; it now says to paste the text instead.
- A failed sample load did nothing; it now says so.
- Theme toggle was larger than the other header buttons.
- The upload box was hidden below the fold on shorter screens.
- The AO3 guide link and pane scrollbars were hard to see in dark mode.
- Picking a skill (or clicking "Did you mean …?") on a line now colours its
  `[Easy: Success]` bracket too, instead of only the name.
- Picking a bench voice on an uncoloured line now wraps its [ruling] too.
- A line you used "Remove formatting" or "Not a check" on no longer gets
  coloured again when you click out of the HTML box.
- The `[—]` and " — " checks in the parser compared against garbled
  characters (no visible effect, but now correct).

## 2026-12-03

### Added
- Light/dark toggle in the header. Follows your OS until you pick one.
- Your HTML autosaves in this browser, so a refresh or closed tab no longer
  loses work.
- `ANCIENT REPTILIAN BRAIN` and `LIMBIC SYSTEM` lines are coloured without a
  check bracket, since they don't roll checks. `THE LIMBIC SYSTEM` and
  `REPTILIAN BRAIN` are accepted as spellings.

### Fixed
- The HTML box was unreadable in Firefox dark mode while typing.
- Footer links stayed dark on the dark footer.

## 2026-10-25

### Added
- Kim's bench voices (`THE LIEUTENANT`, `THE PARTNER`, `THE BOY`) with
  free-form rulings.

## 2026-07-12

### Added
- Reworked touch-up flow: click a line in the preview to set its skill or
  check result.
- Variant spellings of skill names are accepted.
- Homepage badges for "works best on desktop" and the data-loss warning.

## 2026-06-22

### Added
- Comment preview with a rich-text editor and HTML paste detection.

### Fixed
- CSS that broke the AO3 preview, and stray `<br>` handling.

## 2026-06-21

### Added
- First release: chapter formatter and AO3 local previewer.
