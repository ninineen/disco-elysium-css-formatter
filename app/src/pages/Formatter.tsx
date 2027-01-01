import { useState } from "react";
import BlockMenu from "../components/BlockMenu";
import type { Outcome } from "../core/blockEdit";
import FormatterLanding from "../features/formatter/FormatterLanding";
import FormatterWorkspace from "../features/formatter/FormatterWorkspace";
import { fetchSampleDocument } from "../features/formatter/sampleDocument";
import { useFormatter } from "../features/formatter/useFormatter";

export interface FormatterProps {
  onOpenGuide: () => void;
}

export default function Formatter({ onOpenGuide }: FormatterProps) {
  const formatter = useFormatter();

  const [sampleState, setSampleState] = useState<"idle" | "loading" | "error">("idle");

  async function loadSample() {
    setSampleState("loading");
    try {
      formatter.loadFile(await fetchSampleDocument());
      setSampleState("idle");
    } catch {
      setSampleState("error");
    }
  }

  if (formatter.htmlSource === null) {
    return (
      <FormatterLanding
        onFile={formatter.loadFile}
        onOpenGuide={onOpenGuide}
        onTrySample={() => void loadSample()}
        sampleState={sampleState}
        canRestore={formatter.discarded !== null}
          restoreSavedAt={formatter.discardedAt}
        onRestore={formatter.restoreDiscarded}
      />
    );
  }

  return (
    <>
      <FormatterWorkspace
        savedAt={formatter.savedAt}
        htmlSource={formatter.htmlSource}
        activeLine={formatter.activeLine}
        copyStatus={formatter.copyStatus}
        canUndo={formatter.canUndo}
        unrecognizedCount={formatter.unrecognizedCount}
        typos={formatter.typos}
        editorScrollNonce={formatter.editorScrollNonce}
        editorRef={formatter.editorRef}
        previewRef={formatter.previewRef}
        previewOuterRef={formatter.previewOuterRef}
        onReset={formatter.reset}
        onCloseMenu={formatter.closeMenu}
        onCopy={formatter.copyHtml}
        onUndo={formatter.undo}
        onDownload={formatter.downloadHtml}
        onNextUnrecognized={formatter.jumpToNextUnrecognized}
        onEditorChange={formatter.handleEditorChange}
        onEditorBlur={formatter.handleEditorBlur}
        onCaretLine={formatter.handleCaretLine}
        onEditorScroll={formatter.handleEditorScroll}
        onPreviewScroll={formatter.handlePreviewScroll}
        onPreviewMouseDown={formatter.handlePreviewMouseDown}
        onPreviewClick={formatter.handlePreviewClick}
      />
      {formatter.menu && formatter.menuInfo && (
        <BlockMenu
          x={formatter.menu.x}
          y={formatter.menu.y}
          info={formatter.menuInfo}
          issue={formatter.menuIssue}
          onNextIssue={formatter.unrecognizedCount > 1 ? formatter.jumpToNextUnrecognized : undefined}
          onPickSkill={formatter.setActiveSkill}
          onPickOutcome={(outcome: Outcome) => formatter.setActiveOutcome(outcome)}
          onPickDifficulty={formatter.setActiveDifficulty}
          onPickVoice={formatter.setActiveVoice}
          onClear={formatter.clearActiveLine}
          onIgnoreIssue={formatter.ignoreActiveLine}
          onClose={formatter.closeMenu}
        />
      )}
    </>
  );
}