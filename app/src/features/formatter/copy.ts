export const FORMATTER_COPY = {
  intro: {
    title: "Color your Disco Elysium-style skill checks for AO3",
    description: "Drop in your chapter's HTML and skill checks get auto-colored to match the workskin.",
    trySample: "Try a sample",
    loadingSample: "Loading sample…",
    sampleFailed: "Couldn't load the sample. Check your connection and try again.",
    restore: "↩ Restore previous work",
    binaryFile: "That looks like a Word or other binary file. Paste the text instead, or save it as HTML first.",
    guideLink: "New to the workskin? Read the CSS guide on AO3 ↗",
    rulesLink: "See this tool's formatting rules →",
    inputLabel: "Your HTML",
    outputLabel: "Automatically adds classes ✨",
    previewLabel: "How it renders",
    privacyNote: "Runs entirely in your browser nothing is uploaded",
    validationNote: "Make sure your HTML is well-formed first (every tag closed)",
    desktopNote: "Works best on desktop",
    saveWorkNote: "Your work autosaves in this browser only. Clearing site data or \"Start over\" erases it, so keep a copy elsewhere",
  },
  toolbar: {
    startOver: "← Start over",
    copy: "Copy AO3 HTML",
    copied: "Copied!",
    copyFailed: "Copy failed — select text manually",
    copyShortcut: "Ctrl/Cmd+Shift+C",
    undo: "Undo",
    undoShortcut: "Undo last menu change (Ctrl/Cmd+Z)",
    download: "Download .html",
    linesToCheck: (count: number) => `${count} ${count === 1 ? "line" : "lines"} to check →`,
    linesToCheckTitle: "Lines that look like skill checks but weren't colored. Click to jump to the next one.",
  },
  panes: {
    source: "HTML source (Scroll here)",
    preview: "Preview. Click a line to set its skill or check result",
  },
  footer: {
    sourceCode: 'Source code on GitHub. Nothing sketchy, promise',
    reportABug: 'Report a bug',
    bugLink: 'https://github.com/ninineen/disco-elysium-css-formatter/issues/new',
    madeWith: "Made with",
    madeBy: "NiniNeen",
    ninineenUrl: "https://www.ninineen.com",
    kofiUrl: "https://ko-fi.com/ninineen",
    kofiAriaLabel: "Buy me a coffee on Ko-fi",
    sourceUrl: "https://github.com/ninineen/disco-elysium-css-formatter",
  }
} as const;

export const FORMATTER_LINKS = {
  workskinGuide: "https://archiveofourown.org/works/86984576/chapters/230306496",
  kimsBenchFic: "https://archiveofourown.org/works/84782906/chapters/223752386",
} as const;