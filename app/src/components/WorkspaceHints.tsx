import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";

const SEEN_KEY = "de-formatter:hintsSeen";

/** Whether the hints have been shown once already in this browser. */
export function hintsSeen(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return true;
  }
}

function markHintsSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Storage blocked: the hints just show again next time.
  }
}

type Align = "left" | "center" | "right";

interface HintSpec {
  /** CSS selector for the element the arrow points at. */
  target: string;
  /** Fallback selector if the first one isn't on screen. */
  fallback?: string;
  /** Plain wording; also identifies the note. */
  text: string;
  /** Rich version to show instead of `text`, if any. */
  content?: ReactNode;
  /** Long note: allow a wider label so it wraps less. */
  wide?: boolean;
  /**
   * Point inside the target the arrow lands on, as fractions of its width and
   * height. Defaults to just under its bottom-centre.
   */
  fx?: number;
  fy?: number;
  /** Where the label goes, relative to that point. */
  dx: number;
  dy: number;
  align: Align;
  /** Which way the arrow bows: 1 or -1. */
  bend: 1 | -1;
  /** Label sits beside the target (vertically centred) rather than below it. */
  side?: boolean;
  /** Wording for the phone list, when the note's own wording points somewhere. */
  compactText?: string;
  /** No numbered circle on phones (the target is in the middle of the page). */
  noBadge?: boolean;
}

const HINTS: readonly HintSpec[] = [
  {
    target: '[data-hint="start-over"]',
    text: "Back to the homepage. You can restore your work from there",
    dx: -40,
    dy: 70,
    align: "left",
    bend: 1,
  },
  {
    target: '[data-hint="copy"]',
    text: "Copy it, then paste into AO3's HTML editor",
    dx: 10,
    dy: 130,
    align: "left",
    bend: -1,
  },
  {
    target: '[data-hint="lines-to-check"]',
    fallback: '[data-hint="undo"]',
    text: "Lines that look like checks but didn't get colored. Click to go through them",
    dx: 30,
    dy: 70,
    align: "left",
    bend: -1,
  },
  {
    target: '[data-hint="help"]',
    text: "These tips again",
    dx: -30,
    dy: 60,
    align: "right",
    bend: 1,
  },
  {
    target: ".formatter-saved",
    text: "Saved to local storage. Remember to back up your work somewhere else often",
    dx: -10,
    dy: 105,
    align: "right",
    bend: 1,
  },
  {
    target: "[data-hint-demo]",
    fallback: ".preview-pane .de-skill",
    text: "Click any line to pick its skill, result & difficulty",
    compactText: "Tap any line in the preview to pick its skill, result & difficulty",
    noBadge: true,
    fx: 0,
    fy: 0.5,
    dx: -40,
    dy: 0,
    align: "right",
    bend: -1,
    side: true,
  },
  {
    target: ".block-menu .block-menu-outcomes",
    text: "Success or Failure colors the bracket",
    fx: 1,
    fy: 0.5,
    dx: 50,
    dy: -10,
    align: "left",
    bend: -1,
    side: true,
  },
  {
    target: ".block-menu .block-menu-difficulty",
    text: "How hard the roll was",
    fx: 1,
    fy: 0.5,
    dx: 50,
    dy: 30,
    align: "left",
    bend: 1,
    side: true,
  },
  {
    target: ".block-menu .block-menu-skills",
    text: "Wrong skill? Pick the right one",
    fx: 1,
    fy: 0.3,
    dx: 50,
    dy: 50,
    align: "left",
    bend: 1,
    side: true,
  },
  {
    target: ".app-footer .footer-kofi",
    text: "Consider supporting my caffeine addiction so I can write more smut fic",
    content: (
      <>
        Consider supporting my caffeine addiction so I can write more <s>smut</s> fic
      </>
    ),
    fx: 0,
    fy: 0,
    dx: -30,
    dy: -40,
    align: "right",
    bend: 1,
    wide: true,
  },
  {
    target: ".editor-scroll",
    text: "Your HTML. Edit it here and the preview follows",
    compactText: "Your HTML box. Edit it and the preview below follows",
    fx: 0.55,
    fy: 0.55,
    dx: -120,
    dy: 120,
    align: "left",
    bend: 1,
  },
];

interface PlacedHint {
  text: string;
  content?: ReactNode;
  wide?: boolean;
  /** Note points into the demo menu (never hidden by it). */
  inMenu: boolean;
  align: Align;
  /** CSS transform that lines the label up with its anchor point. */
  shift: string;
  labelX: number;
  labelY: number;
  path: string;
  head: string;
}

/** A gently bowed line from the label to the target, with an open arrowhead. */
function arrowBetween(fromX: number, fromY: number, toX: number, toY: number, bend: number) {
  const midX = (fromX + toX) / 2;
  const midY = (fromY + toY) / 2;
  const dx = toX - fromX;
  const dy = toY - fromY;
  const length = Math.hypot(dx, dy) || 1;
  const bow = Math.min(60, length * 0.3) * bend;
  const ctrlX = midX + (-dy / length) * bow;
  const ctrlY = midY + (dx / length) * bow;

  const angle = Math.atan2(toY - ctrlY, toX - ctrlX);
  const size = 9;
  const spread = 0.45;
  const leftX = toX - size * Math.cos(angle - spread);
  const leftY = toY - size * Math.sin(angle - spread);
  const rightX = toX - size * Math.cos(angle + spread);
  const rightY = toY - size * Math.sin(angle + spread);

  return {
    path: `M ${fromX} ${fromY} Q ${ctrlX} ${ctrlY} ${toX} ${toY}`,
    head: `M ${leftX} ${leftY} L ${toX} ${toY} L ${rightX} ${rightY}`,
  };
}

const RAISED_CLASS = "hint-target";

function findTarget(spec: HintSpec): DOMRect | null {
  for (const selector of [spec.target, spec.fallback]) {
    if (!selector) continue;
    const element = document.querySelector(selector);
    const rect = element?.getBoundingClientRect();
    if (element && rect && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
      // Toolbar buttons, the Ko-fi link and the demo menu stay bright above
      // the dimmed page.
      if (element.closest(".formatter-toolbar, .app-footer")) element.classList.add(RAISED_CLASS);
      element.closest(".block-menu")?.classList.add(RAISED_CLASS);
      return rect;
    }
  }
  return null;
}

function clearRaised() {
  document.querySelectorAll(`.${RAISED_CLASS}`).forEach((el) => el.classList.remove(RAISED_CLASS));
}

const DEMO_ATTR = "data-hint-demo";

/** Preview block the demo menu was opened on (the preview re-renders, so the
 *  marker attribute is re-applied from this before each measure). */
let demoBlock = -1;

function markDemoLine() {
  const block = document.querySelector(".preview-pane")?.children[demoBlock];
  block?.querySelector(".de-skill")?.setAttribute(DEMO_ATTR, "");
}

/**
 * Open the line menu on a real check near the top of the preview, so the tips
 * can point into it. Prefers a line with a [bracket] so every section shows.
 */
function openDemoMenu() {
  const lines = Array.from(document.querySelectorAll(".preview-pane > .de-convo"));
  const fitsMenuBelow = (el: Element) => {
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom < window.innerHeight * 0.55;
  };
  const onScreen = (el: Element) => {
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom < window.innerHeight;
  };
  const line =
    lines.find((el) => el.querySelector(".de-check") && fitsMenuBelow(el)) ??
    lines.find(fitsMenuBelow) ??
    lines.find(onScreen);
  const skill = line?.querySelector(".de-skill");
  if (!line || !skill) return;
  demoBlock = Array.from(line.parentElement?.children ?? []).indexOf(line);
  const rect = skill.getBoundingClientRect();
  skill.dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
    })
  );
}

/** Forget the demo line. The menu itself is closed by the parent's onClose. */
function forgetDemoLine() {
  demoBlock = -1;
  document.querySelectorAll(`[${DEMO_ATTR}]`).forEach((el) => el.removeAttribute(DEMO_ATTR));
}

/** Room a side note needs next to the menu. */
const SIDE_NOTE_WIDTH = 230;

/** Menu notes go on the menu's left when there's no room on its right. */
function fitBesideMenu(spec: HintSpec): HintSpec {
  if (!spec.side || spec.fx !== 1) return spec;
  const menu = document.querySelector(".block-menu")?.getBoundingClientRect();
  if (!menu || menu.right + spec.dx + SIDE_NOTE_WIDTH <= window.innerWidth) return spec;
  return { ...spec, fx: 0, dx: -spec.dx, align: "right", bend: spec.bend === 1 ? -1 : 1 };
}

function placeHints(): PlacedHint[] {
  // Keep the site title readable too.
  document.querySelector(".app-header h1")?.classList.add(RAISED_CLASS);
  return HINTS.map(fitBesideMenu).flatMap((spec) => {
    const rect = findTarget(spec);
    if (!rect) return [];
    const toX = rect.left + rect.width * (spec.fx ?? 0.5);
    const toY = spec.fy === undefined ? rect.bottom + 6 : rect.top + rect.height * spec.fy;
    // Keep the whole label on screen, not just its anchor point.
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const labelWidth = (spec.wide ? 19 : 13) * rem;
    const minX = spec.align === "right" ? 12 + labelWidth : 12;
    const maxX = window.innerWidth - 12 - (spec.align === "left" ? labelWidth : 0);
    const labelX = Math.max(minX, Math.min(maxX, toX + spec.dx));
    const labelY = Math.min(window.innerHeight - 60, toY + spec.dy);
    const above = spec.dy < 0 && !spec.side;
    const shiftX = spec.align === "right" ? "-100%" : spec.align === "center" ? "-50%" : "0";
    const shiftY = spec.side ? "-50%" : above ? "-100%" : "0";
    const [startX, startY] = spec.side
      ? [spec.align === "right" ? labelX + 8 : labelX - 8, labelY]
      : [spec.align === "right" ? labelX - 24 : labelX + 24, above ? labelY + 6 : labelY - 8];
    const { path, head } = arrowBetween(startX, startY, toX, toY, spec.bend);
    return [
      {
        text: spec.text,
        content: spec.content,
        wide: spec.wide,
        inMenu: spec.target.startsWith(".block-menu"),
        align: spec.align,
        shift: `translate(${shiftX}, ${shiftY})`,
        labelX,
        labelY,
        path,
        head,
      },
    ];
  });
}

/** Narrow screens get numbered circles and a list instead of arrows. */
const COMPACT_QUERY = "(max-width: 1079px)";

function isCompact(): boolean {
  return window.matchMedia(COMPACT_QUERY).matches;
}

interface CompactNote {
  key: string;
  text: string;
  content?: ReactNode;
  /** Numbered circle's centre, or null when the target isn't on screen. */
  badge: { x: number; y: number } | null;
}

/** Phone version: notes in a list, each tied to its button by a number. */
function placeCompact(): CompactNote[] {
  document.querySelector(".app-header h1")?.classList.add(RAISED_CLASS);
  const notes = HINTS.filter((spec) => !spec.target.startsWith(".block-menu")).map((spec) => {
    // The footer is where the list goes, so the Ko-fi note gets no circle.
    const rect = spec.noBadge || spec.target.startsWith(".app-footer") ? null : findTarget(spec);
    const element = rect && document.querySelector(spec.target);
    let badge = rect ? { x: rect.right - 2, y: rect.top + 2 } : null;
    // A full-width line of text: put the circle just after the words.
    if (element && !element.matches("button, a, .editor-scroll")) {
      const range = document.createRange();
      range.selectNodeContents(element);
      const words = range.getBoundingClientRect();
      badge = { x: words.right + 18, y: words.top + words.height / 2 };
    }
    if (badge) badge.x = Math.min(badge.x, window.innerWidth - 14);
    return {
      key: spec.text,
      text: spec.compactText ?? spec.text,
      content: spec.compactText ? undefined : spec.content,
      badge,
    };
  });
  // Numbered notes first, top to bottom, so the numbers read in order.
  const order = (note: CompactNote) => (note.badge ? note.badge.y * 10000 + note.badge.x : Infinity);
  return notes.sort((a, b) => order(a) - order(b));
}

interface WorkspaceHintsProps {
  onClose: () => void;
}

/**
 * Scribbled notes with arrows over the workspace, Excalidraw-style. Shown once
 * on first visit and from the ? button. Any click or Escape closes it.
 */
export default function WorkspaceHints({ onClose }: WorkspaceHintsProps) {
  const [placed, setPlaced] = useState<PlacedHint[]>([]);
  const [covered, setCovered] = useState<ReadonlySet<string>>(new Set());
  const [compact, setCompact] = useState<CompactNote[] | null>(null);

  // Notes that would sit under the demo menu are hidden (narrow windows).
  useLayoutEffect(() => {
    const menu = document.querySelector(".block-menu")?.getBoundingClientRect();
    const next = new Set<string>();
    if (menu) {
      document.querySelectorAll<HTMLElement>(".hints-label[data-note]").forEach((label) => {
        const note = placed.find((hint) => hint.text === label.dataset.note);
        if (!note || note.inMenu) return;
        const box = label.getBoundingClientRect();
        const overlaps =
          box.left < menu.right && box.right > menu.left && box.top < menu.bottom && box.bottom > menu.top;
        if (overlaps) next.add(note.text);
      });
    }
    setCovered(next);
  }, [placed]);

  useLayoutEffect(() => {
    markHintsSeen();
    const update = () => {
      clearRaised();
      if (isCompact()) {
        setPlaced([]);
        setCompact(placeCompact());
        return;
      }
      setCompact(null);
      markDemoLine();
      setPlaced(placeHints());
    };
    update();
    // The preview is filled in after the first paint, so open the demo menu
    // and measure once it has rendered.
    let measureTimer = 0;
    const openTimer = window.setTimeout(() => {
      // No room for the demo menu and its notes on a phone.
      if (!isCompact()) openDemoMenu();
      measureTimer = window.setTimeout(update, 120);
    }, 80);
    // A freshly loaded document gets its "Saved …" time after the autosave
    // delay, so measure once more after that.
    const lateTimer = window.setTimeout(update, 600);
    window.addEventListener("resize", update);
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(measureTimer);
      window.clearTimeout(lateTimer);
      window.removeEventListener("resize", update);
      clearRaised();
      forgetDemoLine();
    };
  }, []);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  if (compact) {
    let number = 0;
    const numbered = compact.map((note) => ({ ...note, number: note.badge ? ++number : 0 }));
    return (
      <>
        <div className="hints hints-compact" role="dialog" aria-label="Quick tips" onClick={onClose}>
          <ol className="hints-list">
            {numbered.map((note) => (
              <li key={note.key}>
                {note.number ? (
                  <span className="hints-badge" aria-hidden="true">{note.number}</span>
                ) : (
                  <span className="hints-bullet" aria-hidden="true">•</span>
                )}
                <span>{note.content ?? note.text}</span>
              </li>
            ))}
          </ol>
          <button className="hints-close" onClick={onClose} autoFocus>
            Got it, tap anywhere to start
          </button>
        </div>
        <div className="hints-badges" aria-hidden="true">
          {numbered.map((note) =>
            note.badge ? (
              <span key={note.key} className="hints-badge" style={{ left: note.badge.x, top: note.badge.y }}>
                {note.number}
              </span>
            ) : null
          )}
        </div>
      </>
    );
  }

  return (
    <div className="hints" role="dialog" aria-label="Quick tips" onClick={onClose}>
      <svg className="hints-arrows" aria-hidden="true">
        {placed.filter((hint) => !covered.has(hint.text)).map((hint) => (
          <g key={hint.text}>
            <path d={hint.path} />
            <path d={hint.head} />
          </g>
        ))}
      </svg>
      {placed.map((hint) => (
        <p
          key={hint.text}
          data-note={hint.text}
          hidden={covered.has(hint.text)}
          className={`hints-label hints-label-${hint.align}${hint.wide ? " hints-label-wide" : ""}`}
          style={{ left: hint.labelX, top: hint.labelY, transform: hint.shift }}
        >
          {hint.content ?? hint.text}
        </p>
      ))}
      <button className="hints-close" onClick={onClose} autoFocus>
        Got it, click anywhere to start
      </button>
    </div>
  );
}
