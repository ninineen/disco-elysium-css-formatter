import { findSkill, findBenchVoice, type BenchVoiceClass } from "./skills";
import { colorPlainBracket } from "./transform";

export type Outcome = "success" | "failure";

/** Check difficulties from the game, easiest first, with their target totals. */
export const DIFFICULTIES = [
  { name: "Trivial", target: "6–7" },
  { name: "Easy", target: "8–9" },
  { name: "Medium", target: "10–11" },
  { name: "Challenging", target: "12" },
  { name: "Formidable", target: "13" },
  { name: "Legendary", target: "14" },
  { name: "Heroic", target: "15" },
  { name: "Godly", target: "16–17" },
  { name: "Impossible", target: "18–20" },
] as const;
export type Difficulty = (typeof DIFFICULTIES)[number]["name"];

/** Used when a result is picked for a line that has no difficulty yet. */
export const DEFAULT_DIFFICULTY: Difficulty = "Medium";

function findDifficulty(text: string): Difficulty | null {
  const wanted = text.trim().toLowerCase();
  return DIFFICULTIES.find((d) => d.name.toLowerCase() === wanted)?.name ?? null;
}

export interface BlockInfo {
  /** CSS class of the current de-skill span, or null if the line has none. */
  skillCls: string | null;
  /** Outcome of the current de-check span, or null if the line has none. */
  outcome: Outcome | null;
  /** Whether the line contains any [bracket] an outcome could attach to. */
  hasBracket: boolean;
  /** The check's difficulty ("[Easy: Success]" → "Easy"), if it's a known one. */
  difficulty: Difficulty | null;
  /** CSS class of the current de-voice span (Kim's bench), or null. */
  voiceCls: BenchVoiceClass | null;
  /** Whether the line is a Kim's-bench line (de-bench paragraph or de-voice span). */
  isBench: boolean;
}

const SKILL_SPAN_RE = /<span class="de-skill(?:\s+[\w-]+)?">([\s\S]*?)<\/span>/;
const CHECK_SPAN_RE = /<span class="de-check(?:\s+\w+)?">\[([\s\S]*?)\]<\/span>/;
const VOICE_SPAN_RE = /<span class="de-voice(?:\s+[\w-]+)?">([\s\S]*?)<\/span>/;
const BRACKET_RE = /\[([^\]]*)\]/;

export function parseBlock(line: string): BlockInfo {
  const skillCls = line.match(/class="de-skill\s+([\w-]+)"/)?.[1] ?? null;
  const outcomeMatch = line.match(/class="de-check\s+(success|failure)"/)?.[1];
  const outcome: Outcome | null =
    outcomeMatch === "success" || outcomeMatch === "failure" ? outcomeMatch : null;
  const voiceCls =
    (line.match(/class="de-voice\s+([\w-]+)"/)?.[1] as BenchVoiceClass | undefined) ?? null;
  const isBench = /\bde-bench\b/.test(line) || voiceCls !== null;
  const bracketInner = line.match(BRACKET_RE)?.[1] ?? "";
  const colon = bracketInner.indexOf(":");
  const difficulty = colon === -1 ? null : findDifficulty(bracketInner.slice(0, colon));
  return { skillCls, outcome, hasBracket: BRACKET_RE.test(line), difficulty, voiceCls, isBench };
}

/** Add de-convo to the line's <p> class (no-op for non-<p> lines). */
function ensureConvo(line: string): string {
  const open = line.match(/^(\s*)<p([^>]*)>/);
  if (!open) return line;
  const [, indentation, attrs = ""] = open;
  const classAttribute = attrs.match(/class="([^"]*)"/);

  if (!classAttribute) {
    return `${indentation}<p class="de-convo"${attrs}>${line.slice(open[0].length)}`;
  }

  const classNames = classAttribute[1] ?? "";
  if (/\bde-convo\b/.test(classNames)) return line;

  const newAttrs = attrs.replace(/class="([^"]*)"/, `class="de-convo $1"`);
  return `${indentation}<p${newAttrs}>${line.slice(open[0].length)}`;
}

/**
 * Set the line's skill: updates (or creates) the de-skill span AND replaces
 * the visible label text with the skill's canonical name, so recoloring a
 * LOGIC line as INLAND EMPIRE also renames it.
 */
function applySkillUnspaced(line: string, skillName: string): string {
  const skill = findSkill(skillName);
  if (!skill) return line;
  const { className: cls, name: canonicalName } = skill;

  const span = line.match(SKILL_SPAN_RE);
  if (span) {
    const spanContents = span[1] ?? "";
    const trailing = spanContents.match(/\s*$/)?.[0] ?? "";
    return ensureConvo(
      colorPlainBracket(
        line.replace(SKILL_SPAN_RE, `<span class="de-skill ${cls}">${canonicalName}${trailing}</span>`)
      )
    );
  }

  const strong = line.match(/^(\s*<p[^>]*>)<strong>[\s\S]*?<\/strong>/);
  if (strong) {
    return ensureConvo(
      colorPlainBracket(
        line.replace(strong[0], `${strong[1]}<span class="de-skill ${cls}">${canonicalName}</span>`)
      )
    );
  }

  const open = line.match(/^(\s*)<([a-zA-Z][\w-]*)((?:\s[^>]*)?)>/);
  if (!open) return line;
  const head = open[0];
  const rest = line.slice(head.length);
  // Plain uppercase label at the start of the paragraph (e.g. "LOGIC [Easy: ...")
  const label = rest.match(/^[A-Z][A-Z()\- ]*[A-Z)](?=\s*(\[|—|&mdash;))/);
  const body = label ? rest.slice(label[0].length) : ` ${rest}`;
  return ensureConvo(
    colorPlainBracket(`${head}<span class="de-skill ${cls}">${canonicalName}</span>${body}`)
  );
}

/** Add de-bench to the line's <p> class (no-op for non-<p> lines). */
function ensureBench(line: string): string {
  const open = line.match(/^(\s*)<p([^>]*)>/);
  if (!open) return line;
  const [, indentation, attrs = ""] = open;
  const classAttribute = attrs.match(/class="([^"]*)"/);

  if (!classAttribute) {
    return `${indentation}<p class="de-bench"${attrs}>${line.slice(open[0].length)}`;
  }

  const classNames = classAttribute[1] ?? "";
  if (/\bde-bench\b/.test(classNames)) return line;

  const newAttrs = attrs.replace(/class="([^"]*)"/, `class="de-bench $1"`);
  return `${indentation}<p${newAttrs}>${line.slice(open[0].length)}`;
}

/**
 * Set the line's bench voice: updates (or creates) the de-voice span AND
 * replaces the visible label text with the voice's canonical name, so
 * re-voicing a line as THE BOY also renames it. Converts de-skill spans and
 * de-convo paragraphs on the way through — a bench line is never a skill line.
 * Any de-check span becomes a de-ruling span with its bracket text unchanged
 * (rulings are free text, never Success/Failure).
 */
function applyVoiceUnspaced(line: string, voiceName: string): string {
  const voice = findBenchVoice(voiceName);
  if (!voice) return line;
  const { className: cls, name: canonicalName } = voice;

  let out = line;

  const skillSpan = out.match(SKILL_SPAN_RE);
  const voiceSpan = out.match(VOICE_SPAN_RE);
  const span = skillSpan ?? voiceSpan;
  if (span) {
    const trailing = span[1]?.match(/\s*$/)?.[0] ?? "";
    out = out.replace(
      SKILL_SPAN_RE.test(out) ? SKILL_SPAN_RE : VOICE_SPAN_RE,
      `<span class="de-voice ${cls}">${canonicalName}${trailing}</span>`
    );
  } else {
    const strong = out.match(/^(\s*<p[^>]*>)<strong>[\s\S]*?<\/strong>/);
    if (strong) {
      out = out.replace(
        strong[0],
        `${strong[1]}<span class="de-voice ${cls}">${canonicalName}</span>`
      );
    } else {
      const open = out.match(/^(\s*)<([a-zA-Z][\w-]*)((?:\s[^>]*)?)>/);
      if (!open) return line;
      const head = open[0];
      const rest = out.slice(head.length);
      // Plain uppercase label at the start of the paragraph (e.g. "THE BOY [Standing ...")
      const label = rest.match(/^[A-Z][A-Z()\- ]*[A-Z)](?=\s*(\[|—|&mdash;))/);
      const body = label ? rest.slice(label[0].length) : ` ${rest}`;
      out = `${head}<span class="de-voice ${cls}">${canonicalName}</span>${body}`;
    }
  }

  // Swap de-convo for de-bench, then make sure the class is there at all.
  out = out.replace(/^(\s*)<p class="de-convo"/, `$1<p class="de-bench"`);
  out = ensureBench(out);

  // Rulings are free text: keep whatever is inside the brackets. A check span
  // becomes a ruling; a plain [bracket] right after the voice is wrapped too.
  out = out.replace(
    CHECK_SPAN_RE,
    (_m, inner: string) => `<span class="de-ruling">[${inner}]</span>`
  );
  if (!out.includes('class="de-ruling"')) {
    out = out.replace(
      /(<span class="de-voice [^"]*">[^<]*<\/span>\s*)\[([^\]]*)\]/,
      (_m, before: string, inner: string) => `${before}<span class="de-ruling">[${inner.trim()}]</span>`
    );
  }
  return out;
}

/**
 * Set the line's check outcome: updates (or creates) the de-check span AND
 * rewrites the bracket text ([Trivial: Success] -> [Trivial: Failure]),
 * preserving the tier before the colon and a "Critical" modifier. A bracket
 * with no tier, or a skill line with no bracket at all, gets the default
 * difficulty.
 */
function applyOutcomeUnspaced(line: string, outcome: Outcome): string {
  const word = outcome === "success" ? "Success" : "Failure";
  const rewriteInner = (inner: string) => {
    const colon = inner.indexOf(":");
    const critical = /:\s*critical\b/i.test(inner) ? "Critical " : "";
    return colon === -1
      ? `${DEFAULT_DIFFICULTY}: ${word}`
      : `${inner.slice(0, colon)}: ${critical}${word}`;
  };

  if (CHECK_SPAN_RE.test(line)) {
    return line.replace(
      CHECK_SPAN_RE,
      (_m, inner: string) =>
        `<span class="de-check ${outcome}">[${rewriteInner(inner)}]</span>`
    );
  }
  const bracket = line.match(BRACKET_RE);
  if (bracket) {
    const bracketContents = bracket[1] ?? "";
    return line.replace(
      bracket[0],
      `<span class="de-check ${outcome}">[${rewriteInner(bracketContents)}]</span>`
    );
  }
  // No bracket yet: add one straight after the skill label.
  if (SKILL_SPAN_RE.test(line)) {
    return line.replace(
      SKILL_SPAN_RE,
      (span) => `${span} <span class="de-check ${outcome}">[${DEFAULT_DIFFICULTY}: ${word}]</span>`
    );
  }
  return line;
}

/**
 * Set the check's difficulty ([Easy: Success] -> [Heroic: Success]), keeping
 * the result after the colon. Lines without a bracket, and the no-roll [—]
 * bracket, are left alone: pick a result first.
 */
function applyDifficultyUnspaced(line: string, difficulty: Difficulty): string {
  const bracket = line.match(BRACKET_RE);
  if (!bracket) return line;
  const inner = bracket[1] ?? "";
  const colon = inner.indexOf(":");
  const result = (colon === -1 ? inner : inner.slice(colon + 1)).trim();
  if (result === "" || result === "—") return line;
  return line.replace(bracket[0], `[${difficulty}: ${result}]`);
}

/** Unwrap de-skill/de-check/de-voice/de-ruling spans and drop the de-convo/de-bench class. */
export function clearFormatting(line: string): string {
  let out = line
    .replace(/<span class="de-skill[^"]*">([\s\S]*?)<\/span>/g, "$1")
    .replace(/<span class="de-check[^"]*">([\s\S]*?)<\/span>/g, "$1")
    .replace(/<span class="de-voice[^"]*">([\s\S]*?)<\/span>/g, "$1")
    .replace(/<span class="de-ruling[^"]*">([\s\S]*?)<\/span>/g, "$1");
  out = out.replace(/^(\s*)<p class="de-convo"([^>]*)>/, "$1<p$2>");
  out = out.replace(
    /^(\s*)<p class="de-convo ([^"]*)"/,
    `$1<p class="$2"`
  );
  out = out.replace(/^(\s*)<p class="de-bench"([^>]*)>/, "$1<p$2>");
  out = out.replace(
    /^(\s*)<p class="de-bench ([^"]*)"/,
    `$1<p class="$2"`
  );
  return out;
}

// The label (and its bracket) part of a colored line, then everything after.
const LABEL_HEAD_RE =
  /^([\s\S]*?<span class="de-(?:skill|voice)[^"]*">[^<]*<\/span>)((?:\s*(?:<span class="de-(?:check|ruling)[^"]*">[^<]*<\/span>|\[[^\]]*\]))?)([\s\S]*)$/;

/**
 * Make sure a colored line reads "LABEL [Check] — text", the way the game
 * writes it: adds the em dash if it's missing, turns a hyphen or en dash
 * there into one, and leaves a mood tag like "(already crying) —" alone.
 * Lines with no text after the label (stubs) are left as they are.
 */
export function ensureEmDash(line: string): string {
  const match = line.match(LABEL_HEAD_RE);
  if (!match) return line;
  const head = match[1] ?? "";
  const check = match[2] ?? "";
  const rest = match[3] ?? "";
  const close = rest.match(/<\/p>\s*$/)?.[0] ?? "";
  const body = rest.slice(0, rest.length - close.length).replace(/^\s+/, "");
  if (body === "" || body.startsWith("—")) return line;

  const mood = body.match(/^\([^)]*\)/)?.[0] ?? "";
  const afterMood = body.slice(mood.length).replace(/^\s+/, "");
  if (mood && (afterMood === "" || afterMood.startsWith("—"))) return line;

  const text = afterMood.replace(/^[-–]\s+/, "");
  const moodPart = mood ? ` ${mood}` : "";
  return `${head}${check}${moodPart} — ${text}${close}`;
}

/** Only touch the dash when the edit actually changed the line. */
function withEmDash<A extends unknown[]>(edit: (line: string, ...args: A) => string) {
  return (line: string, ...args: A): string => {
    const out = edit(line, ...args);
    return out === line ? line : ensureEmDash(out);
  };
}

/** Set the line's skill (adds the em dash if the line lacks one). */
export const applySkill = withEmDash(applySkillUnspaced);
/** Set the line's bench voice (adds the em dash if the line lacks one). */
export const applyVoice = withEmDash(applyVoiceUnspaced);
/** Set Success/Failure (adds the em dash if the line lacks one). */
export const applyOutcome = withEmDash(applyOutcomeUnspaced);
/** Set the difficulty tier (adds the em dash if the line lacks one). */
export const applyDifficulty = withEmDash(applyDifficultyUnspaced);
