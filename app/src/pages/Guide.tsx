import { DIFFICULTIES } from "../core/blockEdit";
import { EXAMPLE_INPUT, EXAMPLE_OUTPUT } from "../core/guideExample";
import { highlightHtml } from "../core/highlightHtml";
import { transformDocument } from "../core/transform";
import { FORMATTER_LINKS } from "../features/formatter/copy";

const SKILL_EXAMPLE = "<p><strong>VOLITION</strong> [Easy: Success] — Just say it. It won't kill you.</p>";
const FAIL_EXAMPLE = "<p><strong>HALF-LIGHT</strong> [Formidable: Failure] — NO. ABORT.</p>";
const PRIMAL_EXAMPLE = "<p><strong>LIMBIC SYSTEM</strong> (already crying) — Put me back in the boat.</p>";
const BENCH_EXAMPLE = "<p><strong>THE PARTNER</strong> [Entered] — <em>He is owed the reason anyway.</em></p>";

export default function Guide() {
  return (
    <div className="guide">
      <h2>How to write skill checks</h2>
      <p className="guide-lede">Write each check on its own line, like this:</p>
      <TypedAndShown source={SKILL_EXAMPLE} />

      <section className="guide-section">
        <h3>The three rules</h3>
        <ul className="guide-list">
          <li>
            <strong>Skill name in bold</strong>, spelled like the game: <code>VOLITION</code>,{" "}
            <code>INLAND EMPIRE</code>, <code>HALF-LIGHT</code>
          </li>
          <li>
            <strong>Square brackets right after it</strong>: <code>[Easy: Success]</code>
          </li>
          <li>
            <strong>One check per line</strong>
          </li>
        </ul>
      </section>

      <section className="guide-section">
        <h3>What goes in the brackets</h3>
        <ul className="guide-list">
          <li>
            The shape is <code>[Difficulty: Result]</code>
          </li>
          <li>
            Results that get colored: <code>Success</code>, <code>Critical Success</code>{" "}
            (green) and <code>Failure</code> (red)
          </li>
          <li>Anything else stays plain, which is fine for things like <code>[—]</code></li>
        </ul>
        <TypedAndShown source={FAIL_EXAMPLE} />
        <p className="guide-label">Difficulties from the game</p>
        <table className="guide-table">
          <thead>
            <tr>
              <th scope="col">Difficulty</th>
              <th scope="col">Target</th>
            </tr>
          </thead>
          <tbody>
            {DIFFICULTIES.map((d) => (
              <tr key={d.name}>
                <td>
                  <code>{d.name}</code>
                </td>
                <td>{d.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="guide-section">
        <h3>No brackets needed</h3>
        <ul className="guide-list">
          <li>
            <code>ANCIENT REPTILIAN BRAIN</code> and <code>LIMBIC SYSTEM</code> don't
            roll checks
          </li>
          <li>Just bold the name. Brackets still work if you want them</li>
        </ul>
        <TypedAndShown source={PRIMAL_EXAMPLE} />
      </section>

      <section className="guide-section">
        <h3>
          Kim's bench{" "}
          <small>
            (not canon, from{" "}
            <a href={FORMATTER_LINKS.kimsBenchFic} target="_blank" rel="noopener noreferrer">
              Nini's UC41 fic
            </a>
            )
          </small>
        </h3>
        <ul className="guide-list">
          <li>
            Voices: <code>THE LIEUTENANT</code>, <code>THE PARTNER</code>,{" "}
            <code>THE BOY</code>, in bold
          </li>
          <li>
            Brackets can say anything: <code>[Sustained]</code>, <code>[Overruled]</code>,{" "}
            <code>[Standing order]</code>
          </li>
          <li>No difficulty, no Success or Failure</li>
        </ul>
        <TypedAndShown source={BENCH_EXAMPLE} />
      </section>

      <section className="guide-section">
        <h3>When a line doesn't get colored</h3>
        <ul className="guide-list">
          <li>
            <strong>Red bar on the left</strong> in the preview means something's off.
            Hover it to see what
          </li>
          <li>
            <strong>Click the line</strong> to pick its skill, <code>Success</code> or{" "}
            <code>Failure</code>, and difficulty
          </li>
          <li>
            <strong>Lines to check</strong> button (top) jumps to each one
          </li>
          <li>
            Not meant to be a check? Click <strong>Not a check, ignore it</strong>
          </li>
          <li>
            Made a mistake? <strong>Undo</strong> (top) or <code>Ctrl+Z</code>
          </li>
        </ul>
      </section>

      <section className="guide-section">
        <h3>Getting it onto AO3</h3>
        <ul className="guide-list">
          <li>
            Click <strong>Copy AO3 HTML</strong>
          </li>
          <li>
            In the AO3 chapter editor, switch to <strong>HTML</strong> and paste
          </li>
          <li>
            Your work needs the Disco Elysium workskin for the colors to show.{" "}
            <a href={FORMATTER_LINKS.workskinGuide} target="_blank" rel="noopener noreferrer">
              How to add it
            </a>
          </li>
        </ul>
      </section>

      <details className="guide-section guide-details">
        <summary>For HTML folks</summary>
        <ul className="guide-list">
          <li>
            The exact shape it matches:{" "}
            <code>{"<p><strong>SKILL</strong> [Tier: Result] — text</p>"}</code>
          </li>
          <li>
            Output classes: <code>de-convo</code>, <code>de-skill</code>,{" "}
            <code>de-check success</code>/<code>failure</code>, and{" "}
            <code>de-bench</code>, <code>de-voice</code>, <code>de-ruling</code> for the
            bench
          </li>
          <li>
            Entities like <code>&amp;ldquo;</code> and <code>&amp;mdash;</code> become
            real characters; <code>&amp;amp;</code>, <code>&amp;lt;</code>,{" "}
            <code>&amp;gt;</code>, <code>&amp;quot;</code> are kept
          </li>
          <li>Lines you type in the HTML pane get colored when you click out of it</li>
        </ul>
        <p className="guide-label">Before</p>
        <pre className="guide-code" dangerouslySetInnerHTML={{ __html: highlightHtml(EXAMPLE_INPUT) }} />
        <p className="guide-label">After</p>
        <pre className="guide-code" dangerouslySetInnerHTML={{ __html: highlightHtml(EXAMPLE_OUTPUT) }} />
      </details>
    </div>
  );
}

/** What the writer types (as rich text), then how it shows on AO3. */
function TypedAndShown({ source }: { source: string }) {
  return (
    <div className="guide-pair">
      <div>
        <p className="guide-label">You type</p>
        <div className="home-before-after-preview" dangerouslySetInnerHTML={{ __html: source }} />
      </div>
      <div>
        <p className="guide-label">Shows up as</p>
        <div id="workskin">
          <div
            className="userstuff home-before-after-preview"
            dangerouslySetInnerHTML={{ __html: transformDocument(source) }}
          />
        </div>
      </div>
    </div>
  );
}
