import { useEffect, useRef, type KeyboardEvent } from "react";
import { SKILLS, BENCH_VOICES } from "../core/skills";
import { DIFFICULTIES, type BlockInfo, type Difficulty, type Outcome } from "../core/blockEdit";

export interface BlockMenuProps {
  x: number;
  y: number;
  info: BlockInfo;
  /** Why this line looks like a check that wasn't colored, if it does. */
  issue?: string | null;
  /** Shown with the issue when there are other lines to check. */
  onNextIssue?: () => void;
  /** Stop flagging this line. */
  onIgnoreIssue?: () => void;
  onPickSkill: (name: string) => void;
  onPickOutcome: (outcome: Outcome) => void;
  onPickDifficulty: (difficulty: Difficulty) => void;
  onPickVoice: (name: string) => void;
  onClear: () => void;
  onClose: () => void;
}

function menuButtons(menu: HTMLElement | null): HTMLButtonElement[] {
  return menu ? Array.from(menu.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")) : [];
}

export default function BlockMenu({
  x,
  y,
  info,
  issue,
  onNextIssue,
  onIgnoreIssue,
  onPickSkill,
  onPickOutcome,
  onPickDifficulty,
  onPickVoice,
  onClear,
  onClose,
}: BlockMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const hasFormatting = info.skillCls !== null || info.outcome !== null || info.voiceCls !== null;

  // Focus the current choice (or the first one) so the menu is usable from
  // the keyboard straight away.
  useEffect(() => {
    const menu = menuRef.current;
    const target = menu?.querySelector<HTMLButtonElement>(".is-current:not(:disabled)") ?? menuButtons(menu)[0];
    target?.focus({ preventScroll: true });
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (event.target instanceof HTMLSelectElement) return; // let the dropdown use its arrows
    event.preventDefault();
    const buttons = menuButtons(menuRef.current);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    buttons[(index + step + buttons.length) % buttons.length]?.focus();
  }
  // A skill line with no bracket can still take a result: one gets added.
  const canPickOutcome = info.hasBracket || info.skillCls !== null;
  const unavailableOutcomeMessage = "Pick a skill first";

  return (
    <>
      <div className="dropdown-backdrop" onClick={onClose} />
      <div
        className="block-menu"
        style={{ left: x, top: y }}
        ref={menuRef}
        role="menu"
        aria-label="Line formatting"
        onKeyDown={handleKeyDown}
      >
        {issue && (
          <>
            <div className="block-menu-section-label">Why it isn't colored</div>
            <div className="block-menu-hint block-menu-issue" role="note">
              <IssueText issue={issue} onPickSkill={onPickSkill} onPickVoice={onPickVoice} />
            </div>
          </>
        )}
        {info.isBench ? (
          <>
            <div className="block-menu-section-label">Bench voice</div>
            <div className="block-menu-skills">
              {BENCH_VOICES.map((voice) => {
                const isCurrent = voice.className === info.voiceCls;
                return (
                  <button
                    key={voice.name}
                    className={isCurrent ? "skill-dropdown-item is-current" : "skill-dropdown-item"}
                    style={{ color: voice.color }}
                    onClick={() => onPickVoice(voice.name)}
                  >
                    {voice.name}{isCurrent && <span className="skill-current-mark"> {"\u2713"}</span>}
                  </button>
                );
              })}
            </div>
            <div className="block-menu-hint">Rulings are not skill checks — edit the bracket text in the HTML pane.</div>
          </>
        ) : (
          <>
            <div className="block-menu-section-label">Check result</div>
            <div className="block-menu-outcomes">
              <OutcomeButton outcome="success" currentOutcome={info.outcome} disabled={!canPickOutcome} title={unavailableOutcomeMessage} onPick={onPickOutcome} />
              <OutcomeButton outcome="failure" currentOutcome={info.outcome} disabled={!canPickOutcome} title={unavailableOutcomeMessage} onPick={onPickOutcome} />
            </div>
            {!canPickOutcome && <div className="block-menu-hint">{unavailableOutcomeMessage}</div>}

            <div className="block-menu-section-label" id="block-menu-difficulty-label">Difficulty</div>
            <div className="block-menu-difficulty">
              <select
                aria-labelledby="block-menu-difficulty-label"
                value={info.difficulty ?? ""}
                disabled={!info.hasBracket}
                onChange={(event) => onPickDifficulty(event.target.value as Difficulty)}
              >
                <option value="" disabled>
                  {info.hasBracket ? "—" : "Pick a result first"}
                </option>
                {DIFFICULTIES.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name} ({d.target})
                  </option>
                ))}
              </select>
            </div>

            <div className="block-menu-section-label">Skill</div>
            <div className="block-menu-skills">
              {SKILLS.map((skill) => {
                const isCurrent = skill.className === info.skillCls;
                return (
                  <button
                    key={skill.name}
                    className={isCurrent ? "skill-dropdown-item is-current" : "skill-dropdown-item"}
                    style={{ color: skill.color }}
                    onClick={() => onPickSkill(skill.name)}
                  >
                    {skill.name}{isCurrent && <span className="skill-current-mark"> {"\u2713"}</span>}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {hasFormatting && <button className="block-menu-clear" onClick={onClear}>Remove formatting</button>}
        {issue && onIgnoreIssue && (
          <button className="block-menu-clear" onClick={onIgnoreIssue}>Not a check, ignore it</button>
        )}
        {issue && onNextIssue && (
          <button className="block-menu-clear" onClick={onNextIssue}>Next line to check →</button>
        )}
      </div>
    </>
  );
}

/**
 * Shows the issue text; a "Did you mean X?" suggestion becomes a button in
 * X's own color that applies it (renaming the label fixes the typo).
 */
function IssueText({
  issue,
  onPickSkill,
  onPickVoice,
}: {
  issue: string;
  onPickSkill: (name: string) => void;
  onPickVoice: (name: string) => void;
}) {
  const match = issue.match(/^([\s\S]*Did you mean )(.+)\?$/);
  const name = match?.[2];
  const skill = SKILLS.find((s) => s.name === name);
  const voice = BENCH_VOICES.find((v) => v.name === name);
  const target = skill ?? voice;
  if (!match || !name || !target) return <>{issue}</>;

  return (
    <>
      {match[1]}
      <button
        className="block-menu-suggestion"
        style={{ color: target.color }}
        title={`Change the label to ${name}`}
        onClick={() => (skill ? onPickSkill(name) : onPickVoice(name))}
      >
        {name}
      </button>
      ?
    </>
  );
}

interface OutcomeButtonProps {
  outcome: Outcome;
  currentOutcome: Outcome | null;
  disabled: boolean;
  title: string;
  onPick: (outcome: Outcome) => void;
}

function OutcomeButton({ outcome, currentOutcome, disabled, title, onPick }: OutcomeButtonProps) {
  const isCurrent = currentOutcome === outcome;
  const className = `outcome-btn outcome-${outcome}${isCurrent ? " is-current" : ""}`;

  return (
    <button className={className} disabled={disabled} title={disabled ? title : undefined} onClick={() => onPick(outcome)}>
      {outcome === "success" ? "Success" : "Failure"}
    </button>
  );
}