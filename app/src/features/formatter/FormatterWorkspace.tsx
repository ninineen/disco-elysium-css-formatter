import { useState, type MouseEvent, type RefObject } from "react";
import HtmlEditor, { type HtmlEditorHandle } from "../../components/HtmlEditor";
import WorkspaceHints, { hintsSeen } from "../../components/WorkspaceHints";
import { formatSavedTime } from "../../core/savedTime";
import { FORMATTER_COPY } from "./copy";

interface FormatterWorkspaceProps {
  htmlSource: string;
  /** When the work was last autosaved, if known. */
  savedAt: number | null;
  activeLine: number | null;
  copyStatus: "idle" | "success" | "error";
  canUndo: boolean;
  unrecognizedCount: number;
  typos: ReadonlyMap<number, string>;
  editorScrollNonce: number;
  editorRef: RefObject<HtmlEditorHandle | null>;
  previewRef: RefObject<HTMLDivElement | null>;
  previewOuterRef: RefObject<HTMLDivElement | null>;
  onReset: () => void;
  /** Closes the line menu (the tips open it as a demo). */
  onCloseMenu: () => void;
  onCopy: () => void;
  onUndo: () => void;
  onDownload: () => void;
  onNextUnrecognized: () => void;
  onEditorChange: (value: string) => void;
  onEditorBlur: () => void;
  onCaretLine: (line: number) => void;
  onEditorScroll: () => void;
  onPreviewScroll: () => void;
  onPreviewMouseDown: (event: MouseEvent<HTMLDivElement>) => void;
  onPreviewClick: (event: MouseEvent<HTMLDivElement>) => void;
}

export default function FormatterWorkspace({
  htmlSource,
  savedAt,
  activeLine,
  copyStatus,
  canUndo,
  unrecognizedCount,
  typos,
  editorScrollNonce,
  editorRef,
  previewRef,
  previewOuterRef,
  onReset,
  onCloseMenu,
  onCopy,
  onUndo,
  onDownload,
  onNextUnrecognized,
  onEditorChange,
  onEditorBlur,
  onCaretLine,
  onEditorScroll,
  onPreviewScroll,
  onPreviewMouseDown,
  onPreviewClick,
}: FormatterWorkspaceProps) {
  const copy = FORMATTER_COPY;
  const [showHints, setShowHints] = useState(() => !hintsSeen());

  return (
    <div className="formatter">
      <div className="formatter-toolbar">
        <button className="btn" onClick={onReset} data-hint="start-over">{copy.toolbar.startOver}</button>
        <button className="btn btn-primary" onClick={onCopy} title={copy.toolbar.copyShortcut} data-hint="copy">
          {copyStatus === "success"
            ? copy.toolbar.copied
            : copyStatus === "error"
              ? copy.toolbar.copyFailed
              : copy.toolbar.copy}
        </button>
        <button className="btn" onClick={onDownload}>{copy.toolbar.download}</button>
        <button className="btn" onClick={onUndo} disabled={!canUndo} title={copy.toolbar.undoShortcut} data-hint="undo">
          {copy.toolbar.undo}
        </button>
        {unrecognizedCount > 0 && (
          <button className="btn" onClick={onNextUnrecognized} title={copy.toolbar.linesToCheckTitle} data-hint="lines-to-check">
            {copy.toolbar.linesToCheck(unrecognizedCount)}
          </button>
        )}
        {savedAt !== null && (
          <span className="formatter-saved" title={copy.toolbar.savedTitle}>
            {copy.toolbar.saved(formatSavedTime(savedAt))}
          </span>
        )}
        <button
          className="btn formatter-help"
          onClick={() => setShowHints(true)}
          title={copy.toolbar.help}
          aria-label={copy.toolbar.help}
          data-hint="help"
        >
          ?
        </button>
      </div>

      <div className="formatter-panes">
        <section className="pane">
          <div className="pane-label" data-hint="source">{copy.panes.source}</div>
          <HtmlEditor
            ref={editorRef}
            value={htmlSource}
            onChange={onEditorChange}
            onBlur={onEditorBlur}
            typos={typos}
            activeLine={activeLine}
            scrollNonce={editorScrollNonce}
            onCaretLine={onCaretLine}
            onScroll={onEditorScroll}
          />
        </section>

        <section className="pane">
          <div className="pane-label">{copy.panes.preview}</div>
          <div
            id="workskin"
            className="preview-pane-outer"
            ref={previewOuterRef}
            role="region"
            aria-label="Preview"
            tabIndex={0}
            onScroll={onPreviewScroll}
          >
            <div
              ref={previewRef}
              className="userstuff preview-pane"
              onMouseDown={onPreviewMouseDown}
              onClick={onPreviewClick}
            />
          </div>
        </section>
      </div>

      {showHints && <WorkspaceHints
          onClose={() => {
            setShowHints(false);
            onCloseMenu();
          }}
        />}
    </div>
  );
}