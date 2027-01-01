import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import type { HtmlEditorHandle } from "../../components/HtmlEditor";
import {
  applyDifficulty,
  applyOutcome,
  applySkill,
  applyVoice,
  clearFormatting,
  parseBlock,
  type Difficulty,
  type Outcome,
} from "../../core/blockEdit";
import { formatChapter, formatEdited } from "../../core/cleanHtml";
import {
  getTopVisibleFraction,
  nearestBlockIndex,
  scrollElementIntoFraction,
} from "../../core/paneSync";
import { diagnoseLine, misspeltLabel } from "../../core/transform";
import { copyText } from "./copyText";
import { renderPreview, type PreviewBlock } from "./previewBlocks";

interface MenuPosition {
  x: number;
  y: number;
}
type CopyStatus = "idle" | "success" | "error";

const MENU_DIMENSIONS = { width: 240, height: 470 } as const;
const SCROLL_SYNC_RELEASE_DELAY_MS = 150;
const STORAGE_KEY = "de-formatter:htmlSource";
// What "Start over" threw away, so it can be brought back from the homepage.
const DISCARDED_KEY = "de-formatter:discarded";
// When the work was last changed (ms since epoch), shown as "Saved …".
const SAVED_AT_KEY = "de-formatter:savedAt";
const DISCARDED_AT_KEY = "de-formatter:discardedAt";

function readTime(key: string): number | null {
  const value = Number(readStored(key));
  return Number.isFinite(value) && value > 0 ? value : null;
}
// Lines the writer said aren't checks ("Remove formatting" / "Ignore this
// line"), stored by their exact text so editing a line brings its check back.
const IGNORED_KEY = "de-formatter:ignoredLines";

function loadIgnored(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(readStored(IGNORED_KEY) ?? "[]");
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}
const SAVE_DELAY_MS = 300;
const UNDO_LIMIT = 50;
// Checking a whole chapter takes well under a millisecond; the pause is only
// so the red bars don't flicker on and off mid-word while typing.
const TYPING_CHECK_DELAY_MS = 400;

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage full or unavailable (e.g. private mode) — nothing to do.
  }
}

const loadSaved = () => readStored(STORAGE_KEY);

/** The saved work, formatted in case an older version saved it as a full page. */
function openSaved(): string | null {
  const saved = loadSaved();
  if (saved === null) return null;
  const formatted = formatEdited(saved, loadIgnored());
  // Stored right away, so "Saved …" keeps the time of the last real edit.
  if (formatted !== saved) writeStored(STORAGE_KEY, formatted);
  return formatted;
}

/** Save the work, stamping the time only when it actually changed. */
function saveSource(value: string | null): number | null {
  if (value === loadSaved()) return readTime(SAVED_AT_KEY);
  const now = value === null ? null : Date.now();
  writeStored(STORAGE_KEY, value);
  writeStored(SAVED_AT_KEY, now === null ? null : String(now));
  return now;
}

type Pane = "source" | "preview";
type LineUpdate = (line: string) => string;

export function useFormatter() {
  const [htmlSource, setHtmlSource] = useState<string | null>(openSaved);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [menu, setMenu] = useState<MenuPosition | null>(null);
  const [editorScrollNonce, setEditorScrollNonce] = useState(0);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [discarded, setDiscarded] = useState<string | null>(() => readStored(DISCARDED_KEY));
  const [savedAt, setSavedAt] = useState<number | null>(() => readTime(SAVED_AT_KEY));
  const [discardedAt, setDiscardedAt] = useState<number | null>(() => readTime(DISCARDED_AT_KEY));
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [ignored, setIgnored] = useState<Set<string>>(loadIgnored);
  const copyStatusTimeout = useRef<number | undefined>(undefined);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewOuterRef = useRef<HTMLDivElement>(null);
  const previewBlocks = useRef<PreviewBlock[]>([]);
  const [isPreviewPressed, setIsPreviewPressed] = useState(false);
  const editorRef = useRef<HtmlEditorHandle>(null);
  const drivingPane = useRef<Pane | null>(null);
  const driveTimeout = useRef<number | undefined>(undefined);

  const lines = useMemo(() => (htmlSource ?? "").split("\n"), [htmlSource]);
  // While typing, checks run on a short delay; everything else is immediate.
  const [checkedSource, setCheckedSource] = useState(htmlSource);
  const isTyping = useRef(false);
  useEffect(() => {
    if (!isTyping.current) {
      setCheckedSource(htmlSource);
      return;
    }
    const timeout = window.setTimeout(() => {
      isTyping.current = false;
      setCheckedSource(htmlSource);
    }, TYPING_CHECK_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [htmlSource]);
  const checkedLines = useMemo(() => (checkedSource ?? "").split("\n"), [checkedSource]);

  // Line index → plain-words reason it looks like a check that wasn't colored.
  const issues = useMemo(() => {
    const found = new Map<number, string>();
    checkedLines.forEach((line, index) => {
      if (ignored.has(line.trim())) return;
      const issue = diagnoseLine(line);
      if (issue !== null) found.set(index, issue);
    });
    return found;
  }, [checkedLines, ignored]);
  // Mid-typing, a stale check can only be trusted if no lines were added or
  // removed since; otherwise its indexes would mark the wrong paragraphs.
  const markersInSync = checkedLines.length === lines.length;
  const unrecognizedLines = useMemo(() => [...issues.keys()], [issues]);
  // Misspelt labels on flagged lines, for the editor's squiggly underline.
  const typos = useMemo(() => {
    const found = new Map<number, string>();
    if (!markersInSync) return found;
    for (const index of issues.keys()) {
      const label = misspeltLabel(checkedLines[index] ?? "");
      if (label) found.set(index, label);
    }
    return found;
  }, [issues, checkedLines, markersInSync]);
  const menuInfo = useMemo(() => {
    if (activeLine === null) return null;
    const line = lines[activeLine];
    return line === undefined ? null : parseBlock(line);
  }, [activeLine, lines]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setSavedAt(saveSource(htmlSource)), SAVE_DELAY_MS);
    // Flush immediately if the tab closes before the debounce fires.
    const flush = () => saveSource(htmlSource);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("pagehide", flush);
    };
  }, [htmlSource]);

  // Ends a press on the preview, just after its click has been handled.
  useEffect(() => {
    if (!isPreviewPressed) return;
    const release = () => window.setTimeout(() => setIsPreviewPressed(false));
    const endings = ["mouseup", "dragend", "contextmenu"] as const;
    endings.forEach((type) => window.addEventListener(type, release));
    return () => endings.forEach((type) => window.removeEventListener(type, release));
  }, [isPreviewPressed]);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview || htmlSource === null) return;
    // Redrawing mid-press would swap out the pressed line and lose the click.
    // Pressing leaves the HTML box, which often causes a redraw.
    if (isPreviewPressed) return;

    previewBlocks.current = renderPreview(preview, htmlSource);
    for (const { element, line } of previewBlocks.current) {
      element.classList.add("preview-block");
      element.classList.toggle("active-block", line === activeLine);
      // Preview-only markers; they never reach the copied HTML.
      const issue = markersInSync ? issues.get(line) : undefined;
      element.classList.toggle("needs-check", issue !== undefined);
      if (issue === undefined) element.removeAttribute("title");
      else element.setAttribute("title", issue);
    }
  }, [activeLine, htmlSource, isPreviewPressed, issues, markersInSync]);

  // Keyboard shortcuts while the workspace is open: Ctrl/Cmd+Z undoes menu
  // edits (the textarea keeps its own undo while focused), Ctrl/Cmd+Shift+C
  // copies the AO3 HTML.
  const shortcuts = useRef({ undo: () => {}, copy: () => {} });
  useEffect(() => {
    if (htmlSource === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const inField = event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement;
      if (key === "z" && !event.shiftKey && !inField) {
        event.preventDefault();
        shortcuts.current.undo();
      } else if (key === "c" && event.shiftKey) {
        event.preventDefault();
        shortcuts.current.copy();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [htmlSource === null]); // eslint-disable-line react-hooks/exhaustive-deps

  function updateIgnored(next: Set<string>) {
    setIgnored(next);
    writeStored(IGNORED_KEY, next.size === 0 ? null : JSON.stringify([...next]));
  }

  function ignoreLine(line: string) {
    updateIgnored(new Set(ignored).add(line.trim()));
  }

  function pushUndo() {
    if (htmlSource === null) return;
    setUndoStack((stack) => [...stack.slice(-(UNDO_LIMIT - 1)), htmlSource]);
  }

  function undo() {
    const previous = undoStack[undoStack.length - 1];
    if (previous === undefined) return;
    setUndoStack((stack) => stack.slice(0, -1));
    setHtmlSource(previous);
    setMenu(null);
  }

  function loadFile(text: string) {
    setHtmlSource(formatChapter(text));
    setUndoStack([]);
    setActiveLine(null);
    setMenu(null);
    setDiscarded(null);
    setDiscardedAt(null);
    writeStored(DISCARDED_KEY, null);
    writeStored(DISCARDED_AT_KEY, null);
    updateIgnored(new Set());
  }

  function reset() {
    if (htmlSource !== null && htmlSource.trim() !== "") {
      const editedAt = savedAt ?? Date.now();
      setDiscarded(htmlSource);
      setDiscardedAt(editedAt);
      writeStored(DISCARDED_KEY, htmlSource);
      writeStored(DISCARDED_AT_KEY, String(editedAt));
    }
    setHtmlSource(null);
    setUndoStack([]);
    setActiveLine(null);
    setMenu(null);
    setCopyStatus("idle");
  }

  function restoreDiscarded() {
    if (discarded === null) return;
    // Save it straight away with its original time, so "Saved …" shows when
    // it was last edited rather than when it was restored.
    const editedAt = discardedAt ?? Date.now();
    const restored = formatEdited(discarded, ignored);
    writeStored(STORAGE_KEY, restored);
    writeStored(SAVED_AT_KEY, String(editedAt));
    setSavedAt(editedAt);
    setHtmlSource(restored);
    setDiscarded(null);
    setDiscardedAt(null);
    writeStored(DISCARDED_KEY, null);
    writeStored(DISCARDED_AT_KEY, null);
  }

  /** Jump to the next line that looks like a check but wasn't coloured. */
  function jumpToNextUnrecognized() {
    if (unrecognizedLines.length === 0) return;
    const next =
      unrecognizedLines.find((line) => activeLine === null || line > activeLine) ?? unrecognizedLines[0];
    if (next === undefined) return;
    setActiveLine(next);
    setEditorScrollNonce((nonce) => nonce + 1);
    const block = previewBlocks.current.find(({ line }) => line === next)?.element;
    if (!block) {
      setMenu(null);
      return;
    }
    // Hold off the editor→preview scroll sync so the menu stays by its line.
    markDrivingPane("preview");
    block.scrollIntoView({ block: "center" });
    const rect = block.getBoundingClientRect();
    setMenu(getMenuPosition(rect.left + 24, rect.bottom));
  }

  function downloadHtml() {
    if (htmlSource === null) return;
    const url = URL.createObjectURL(new Blob([formatEdited(htmlSource, ignored)], { type: "text/html" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "chapter-formatted.html";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handlePreviewMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.button === 0) setIsPreviewPressed(true);
  }

  function handlePreviewClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const block = previewBlocks.current.find(({ element }) => element.contains(target));
    if (!block) {
      setMenu(null);
      setActiveLine(null);
      return;
    }

    // Hold off the editor→preview scroll sync so the line stays by its menu.
    markDrivingPane("preview");
    setActiveLine(block.line);
    setEditorScrollNonce((nonce) => nonce + 1);
    setMenu(getMenuPosition(event.clientX, block.element.getBoundingClientRect().bottom));
  }

  function handleCaretLine(line: number) {
    if (menu) return;
    setActiveLine(line);
    // The preview follows the caret; don't let that scroll the editor back.
    markDrivingPane("source");
    const block = previewBlocks.current.find((candidate) => candidate.line === line);
    block?.element.scrollIntoView({ block: "nearest" });
  }

  function handleEditorChange(value: string) {
    isTyping.current = true;
    // Typing has its own native undo; an older menu snapshot would wipe it.
    setUndoStack([]);
    setHtmlSource(value);
    setMenu(null);
    const lineCount = value.split("\n").length;
    setActiveLine((line) => (line !== null && line >= lineCount ? null : line));
  }

  /** Leaving the HTML box: color any checks that were typed or fixed by hand. */
  function handleEditorBlur() {
    isTyping.current = false;
    if (htmlSource === null) return;
    // Lines the writer un-formatted or ignored stay plain.
    const recolored = formatEdited(htmlSource, ignored);
    if (recolored === htmlSource) {
      setCheckedSource(htmlSource);
      return;
    }
    pushUndo();
    setHtmlSource(recolored);
  }

  function handleEditorScroll() {
    if (drivingPane.current === "preview") return;
    markDrivingPane("source");

    const topLine = editorRef.current?.getTopLine();
    const previewOuter = previewOuterRef.current;
    if (!topLine || !previewOuter) return;

    if (editorRef.current?.isScrolledToBottom()) {
      previewOuter.scrollTop = previewOuter.scrollHeight;
      return;
    }

    if (topLine.line === 0 && topLine.fraction >= 0) {
      previewOuter.scrollTop = 0;
      return;
    }

    const blocks = previewBlocks.current;
    const block = blocks[nearestBlockIndex(blocks.map(({ line }) => line), topLine.line)];
    if (!block) return;
    scrollElementIntoFraction(previewOuter, block.element, topLine.fraction);
  }

  function handlePreviewScroll() {
    if (drivingPane.current === "source") return;
    markDrivingPane("preview");

    const previewOuter = previewOuterRef.current;
    if (!previewOuter) return;

    if (isScrolledToBottom(previewOuter)) {
      editorRef.current?.scrollToBottom();
      return;
    }

    const blocks = previewBlocks.current;
    const top = getTopVisibleFraction(previewOuter, blocks.map(({ element }) => element));
    if (!top) return;

    const lineIndex = blocks[top.index]?.line;
    if (lineIndex !== undefined) editorRef.current?.scrollToLine(lineIndex, top.fraction);
  }

  function markDrivingPane(pane: Pane) {
    drivingPane.current = pane;
    window.clearTimeout(driveTimeout.current);
    driveTimeout.current = window.setTimeout(() => {
      drivingPane.current = null;
    }, SCROLL_SYNC_RELEASE_DELAY_MS);
  }

  function updateActiveLine(update: LineUpdate) {
    if (htmlSource === null || activeLine === null) return;
    const currentLine = lines[activeLine];
    if (currentLine === undefined) return;

    const nextLines = [...lines];
    nextLines[activeLine] = update(currentLine);
    const next = nextLines.join("\n");
    if (next !== htmlSource) pushUndo();
    setHtmlSource(next);
    setMenu(null);
  }

  async function copyHtml() {
    if (htmlSource === null) return;

    const didCopy = await copyText(formatEdited(htmlSource, ignored));
    setCopyStatus(didCopy ? "success" : "error");
    window.clearTimeout(copyStatusTimeout.current);
    copyStatusTimeout.current = window.setTimeout(() => {
      setCopyStatus("idle");
    }, 2500);
  }

  shortcuts.current = { undo, copy: () => void copyHtml() };

  return {
    htmlSource,
    discarded,
    discardedAt,
    savedAt,
    canUndo: undoStack.length > 0,
    unrecognizedCount: unrecognizedLines.length,
    typos,
    menuIssue: activeLine === null ? null : issues.get(activeLine) ?? null,
    activeLine,
    menu,
    menuInfo,
    copyStatus,
    editorScrollNonce,
    editorRef,
    previewRef,
    previewOuterRef,
    loadFile,
    reset,
    restoreDiscarded,
    undo,
    downloadHtml,
    jumpToNextUnrecognized,
    copyHtml,
    closeMenu: () => setMenu(null),
    // Removing formatting says "this isn't a check", so stop flagging it too.
    clearActiveLine: () =>
      updateActiveLine((line) => {
        const cleared = clearFormatting(line);
        ignoreLine(cleared);
        return cleared;
      }),
    ignoreActiveLine: () => {
      const line = activeLine === null ? undefined : lines[activeLine];
      if (line !== undefined) ignoreLine(line);
      setMenu(null);
    },
    setActiveSkill: (skill: string) => updateActiveLine((line) => applySkill(line, skill)),
    setActiveOutcome: (outcome: Outcome) => updateActiveLine((line) => applyOutcome(line, outcome)),
    setActiveDifficulty: (difficulty: Difficulty) =>
      updateActiveLine((line) => applyDifficulty(line, difficulty)),
    setActiveVoice: (voice: string) => updateActiveLine((line) => applyVoice(line, voice)),
    handlePreviewMouseDown,
    handlePreviewClick,
    handleCaretLine,
    handleEditorChange,
    handleEditorBlur,
    handleEditorScroll,
    handlePreviewScroll,
  };
}

function getMenuPosition(clickX: number, blockBottom: number): MenuPosition {
  return {
    x: Math.max(8, Math.min(clickX, window.innerWidth - MENU_DIMENSIONS.width)),
    y: Math.max(8, Math.min(blockBottom + 6, window.innerHeight - MENU_DIMENSIONS.height)),
  };
}
function isScrolledToBottom(container: HTMLElement): boolean {
  return container.scrollTop + container.clientHeight >= container.scrollHeight - 1;
}
