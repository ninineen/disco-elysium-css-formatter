import { useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import { formatSavedTime } from "../../core/savedTime";
import { CheckIcon, DesktopIcon, LockIcon, WarningIcon } from "../../components/icons";
import UploadBox from "../../components/UploadBox";
import { EXAMPLE_INPUT, EXAMPLE_OUTPUT } from "../../core/guideExample";
import { highlightHtml } from "../../core/highlightHtml";
import { FORMATTER_COPY, FORMATTER_LINKS } from "./copy";

interface FormatterLandingProps {
  onFile: (text: string) => void;
  onOpenGuide: () => void;
  onTrySample: () => void;
  sampleState: "idle" | "loading" | "error";
  canRestore: boolean;
  /** When the restorable work was last edited. */
  restoreSavedAt: number | null;
  onRestore: () => void;
}

export default function FormatterLanding({
  onFile,
  onOpenGuide,
  onTrySample,
  sampleState,
  canRestore,
  restoreSavedAt,
  onRestore,
}: FormatterLandingProps) {
  const copy = FORMATTER_COPY.intro;
  // What's waiting on the "replace your previous work?" popup, if anything.
  const [pending, setPending] = useState<{ kind: "sample" } | { kind: "file"; text: string } | null>(
    null
  );

  // Loading anything replaces the work Restore would bring back, so ask first.
  function handleTrySample() {
    if (canRestore) setPending({ kind: "sample" });
    else onTrySample();
  }

  function handleFile(text: string) {
    if (canRestore) setPending({ kind: "file", text });
    else onFile(text);
  }

  function confirmPending() {
    if (!pending) return;
    setPending(null);
    if (pending.kind === "sample") onTrySample();
    else onFile(pending.text);
  }

  return (
    <div className="formatter-empty">
      <div className="home">
        <section className="home-intro">
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
          <div className="home-links">

            <a
              className="home-link"
              href={FORMATTER_LINKS.workskinGuide}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.guideLink}
            </a>
            <button className="home-link home-link-btn" onClick={onOpenGuide}>
              {copy.rulesLink}
            </button>
          </div>
        </section>

        <section className="home-demo-card" aria-label="Formatter example">
          <div className="home-before-after">
            <CodeExample label={copy.inputLabel} source={EXAMPLE_INPUT} />
            <DemoArrow />
            <CodeExample label={copy.outputLabel} source={EXAMPLE_OUTPUT} />
            <DemoArrow />
            <RenderedExample label={copy.previewLabel} html={EXAMPLE_OUTPUT} />
          </div>
        </section>

        <aside className="home-protip" aria-label="Formatting pro tip">
          <span className="home-protip-sparkle" aria-hidden="true">{"\u2726"}</span>
          <p><strong>Pro tip:</strong> Paste your rich text into the AO3 Chapter/New Work editor, then switch to HTML mode. It is the quickest way to turn your rich-text chapter into clean HTML that this tool likes :3</p>
        </aside>

        <aside className="home-protip home-protip-warning" aria-label="Plain text note">
          <span className="home-protip-sparkle" aria-hidden="true">!</span>
          <p>
            Plain text might work too,{" "}
            <button className="inline-link" onClick={onOpenGuide}>see the Guide</button>.
            I can't promise the parser will be happy with it though (might be buggy, sorry)
          </p>
        </aside>

        <section className="home-upload-section">
          {canRestore && (
            <button className="btn" onClick={onRestore}>
              {copy.restore}
              {restoreSavedAt !== null && (
                <span className="btn-note"> ({copy.lastEdited(formatSavedTime(restoreSavedAt))})</span>
              )}
            </button>
          )}
          <button
            className="btn btn-primary home-sample-button"
            onClick={handleTrySample}
            disabled={sampleState === "loading"}
          >
            {sampleState === "loading" ? copy.loadingSample : copy.trySample}
          </button>
          {sampleState === "error" && <p className="upload-box-hint" role="alert">{copy.sampleFailed}</p>}
          {pending && (
            <ConfirmDialog
              title={copy.replaceConfirm.title}
              body={pending.kind === "sample" ? copy.replaceConfirm.sampleBody : copy.replaceConfirm.fileBody}
              confirmLabel={
                pending.kind === "sample" ? copy.replaceConfirm.confirmSample : copy.replaceConfirm.confirmFile
              }
              cancelLabel={copy.replaceConfirm.cancel}
              onCancel={() => setPending(null)}
              onConfirm={confirmPending}
            />
          )}
          <div className="home-upload-divider" aria-hidden="true">or</div>
          <UploadBox onFile={handleFile} />
          <div className="home-badges">
            <span className="home-badge"><LockIcon />{copy.privacyNote}</span>
            <span className="home-badge"><CheckIcon />{copy.validationNote}</span>
            <span className="home-badge"><DesktopIcon />{copy.desktopNote}</span>
            <span className="home-badge home-badge-warning"><WarningIcon />{copy.saveWorkNote}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

function CodeExample({ label, source }: { label: string; source: string }) {
  return (
    <div className="home-before-after-col">
      <div className="home-before-after-label">{label}</div>
      <pre className="guide-code" dangerouslySetInnerHTML={{ __html: highlightHtml(source) }} />
    </div>
  );
}

function RenderedExample({ label, html }: { label: string; html: string }) {
  return (
    <div className="home-before-after-col">
      <div className="home-before-after-label">{label}</div>
      <div id="workskin">
        <div className="userstuff home-before-after-preview" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}

function DemoArrow() {
  return <div className="home-before-after-arrow" aria-hidden="true">{"\u2192"}</div>;
}