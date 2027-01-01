import { BENCH_VOICES, SKILLS, findSkill, findBenchVoice, type SkillClass } from "./skills";
import { decodeTypographicEntities } from "./entities";

/**
 * Given the raw skill label from inside <strong>…</strong>, return the CSS
 * class, or null if the label is not a recognised skill name, in any case.
 * Sub-skills like "PERCEPTION (HEARING)" map to "perception".
 */
export function skillClass(label: string): SkillClass | null {
  const base = label.replace(/\s*\(.*\)$/, "").trim().toUpperCase();
  return findSkill(base)?.className ?? null;
}

/** Skills that may appear without a check bracket (they never roll). */
const PRIMAL_CLASSES: ReadonlySet<SkillClass> = new Set<SkillClass>([
  "ancient-reptilian-brain",
  "limbic-system",
]);

/**
 * Determine success/failure class from the bracket content.
 * Returns "success" | "failure" | null (for [—] or unrecognised).
 */
export function checkClass(bracketInner: string): "success" | "failure" | null {
  if (bracketInner === "—") return null;
  if (/:\s*(critical\s+)?success/i.test(bracketInner)) return "success";
  if (/:\s*(critical\s+)?failure/i.test(bracketInner)) return "failure";
  return null;
}

/**
 * Attempt to transform a Kim's-bench line:
 *   <p><strong>THE PARTNER</strong> [Entered] — body</p>
 *   <p><strong>THE PARTNER [Entered]</strong> — body</p>  ← ruling bolded with the label
 *
 * Output:
 *   <p class="de-bench"><span class="de-voice partner">THE PARTNER</span>
 *   <span class="de-ruling">[Entered]</span> — body</p>
 *
 * Returns null if the line is not a bench line (voice name not recognised, or
 * no ruling bracket). Ruling text is free-form and always wrapped in de-ruling.
 */
function tryTransformBenchLine(line: string): string | null {
  const match = line.match(/^<p>(<strong>(.+?)<\/strong>)([\s\S]*)(<\/p>)$/);
  if (!match) return null;

  const rawLabel = match[2];
  const rest = match[3];
  const closeTag = match[4];
  if (rawLabel === undefined || rest === undefined || closeTag === undefined) {
    return null;
  }

  // The ruling bracket may sit inside the bold (with the label) or just after it.
  let voiceLabel = rawLabel;
  let ruling: string | null = null;
  let remainder = rest;

  const bracketInLabel = rawLabel.match(/^([\s\S]*?)\s*\[([^\]]*)\]\s*$/);
  if (bracketInLabel) {
    voiceLabel = bracketInLabel[1] ?? "";
    ruling = (bracketInLabel[2] ?? "").trim();
  } else {
    const trimmedRest = rest.trimStart();
    if (!trimmedRest.startsWith("[")) return null;
    const bracketEnd = trimmedRest.indexOf("]");
    if (bracketEnd === -1) return null;
    ruling = trimmedRest.slice(1, bracketEnd).trim();
    remainder = trimmedRest.slice(bracketEnd + 1);
  }

  const voice = findBenchVoice(voiceLabel.trim());
  if (!voice) return null;

  const label = voiceLabel.trim();
  return `<p class="de-bench"><span class="de-voice ${voice.className}">${label}</span> <span class="de-ruling">[${ruling}]</span>${remainder}${closeTag}`;
}

/**
 * Attempt to transform a single line. Returns the transformed string, or the
 * original line unchanged if it doesn't match the exact skill-check pattern.
 *
 * Input pattern (single line):
 *   <p><strong>SKILL NAME</strong> [bracket] optional mood tag — body</p>
 *   <p><strong>SKILL NAME</strong> [—]</p>   â† stub: no body
 *
 * Output:
 *   <p class="de-convo"><span class="de-skill cls">SKILL NAME</span>
 *   <span class="de-check success|failure">[bracket]</span> mood — body</p>
 */
export function transformLine(input: string): string {
  if (input.includes('class="de-skill')) return colorPlainBracket(input);
  const line = tidyLabel(boldBareLabel(input));
  const benchLine = tryTransformBenchLine(line);
  if (benchLine !== null) return benchLine;

  const skillMatch = line.match(
    /^<p>(<strong>(.+?)<\/strong>)([\s\S]*)(<\/p>)$/
  );
  if (!skillMatch) return line;

  const rawLabel = skillMatch[2];
  const rest = skillMatch[3];
  const closeTag = skillMatch[4];
  if (rawLabel === undefined || rest === undefined || closeTag === undefined) {
    return line;
  }
  const cls = skillClass(rawLabel);
  if (!cls) return line; // bold prose, not a skill check

  const trimmedRest = rest.trimStart();
  if (!trimmedRest) return line;
  // "Logic" in bold may be ordinary prose; only a result makes it a check.
  if (rawLabel !== rawLabel.toUpperCase() && !STARTS_WITH_RESULT.test(trimmedRest)) return line;

  const bracketStart = trimmedRest.indexOf("[");
  if (bracketStart !== 0) {
    // The primal voices speak unprompted in the game — no check, no bracket.
    if (!PRIMAL_CLASSES.has(cls)) return line;
    return `<p class="de-convo"><span class="de-skill ${cls}">${rawLabel}</span>${rest}${closeTag}`;
  }

  const bracketEnd = trimmedRest.indexOf("]");
  if (bracketEnd === -1) return line;

  const rawBracket = trimmedRest.slice(1, bracketEnd);
  const trimmedBracket = rawBracket.trim();

  const afterBracket = trimmedRest.slice(bracketEnd + 1);

  const chkCls = checkClass(trimmedBracket);

  let checkPart: string;
  if (chkCls) {
    checkPart = `<span class="de-check ${chkCls}">[${trimmedBracket}]</span>`;
  } else {
    checkPart = `[${trimmedBracket}]`;
  }

  const sepIdx = afterBracket.indexOf(" — ");
  let moodPart = "";
  let bodyPart = "";

  if (sepIdx === -1) {
    moodPart = afterBracket;
    bodyPart = "";
  } else {
    moodPart = afterBracket.slice(0, sepIdx);
    bodyPart = afterBracket.slice(sepIdx);
  }

  const skillSpan = `<span class="de-skill ${cls}">${rawLabel}</span>`;
  const body = bodyPart;

  return `<p class="de-convo">${skillSpan} ${checkPart}${moodPart}${body}${closeTag}`;
}

/**
 * Run transformLine() over every line of a full HTML document, after
 * decoding typographic entities (smart quotes, dashes, etc.) so the raw
 * HTML pane reads as prose rather than entity soup.
 */
export function transformDocument(html: string): string {
  return recolorDocument(splitChecks(wrapPlainText(html)));
}

/**
 * Re-run the line parser over HTML that's already been through
 * transformDocument (e.g. after hand edits). Colored lines pass through
 * unchanged; newly well-formed check lines get colored. Lines in `keepAsIs`
 * (trimmed text the writer un-formatted or marked "not a check") are skipped.
 * Windows line endings come out as plain "\n".
 */
export function recolorDocument(html: string, keepAsIs: ReadonlySet<string> = new Set()): string {
  return decodeTypographicEntities(html)
    .split(/\r\n?|\n/)
    .map((line) => (keepAsIs.has(line.trim()) ? line : transformLine(line)))
    .join("\n");
}

// A skill or bench name typed without bold, straight before its [bracket] or
// dash: "VOLITION [Easy: Success] — …". Sub-skills keep their "(HEARING)".
const UNBOLDED_LABEL = /^<p>([A-Z][A-Z/' -]*?(?:\s*\([A-Za-z ]+\))?)(\s*(?:\[|—|–))/;

/**
 * Plain text loses bold, so a known ALL-CAPS name at the start of a line
 * followed by its bracket or dash is bolded for the writer. Unknown names are
 * left alone so typos still get flagged.
 */
function boldBareLabel(line: string): string {
  const match = line.match(UNBOLDED_LABEL);
  if (!match) return line;
  const name = (match[1] ?? "").trim();
  if (skillClass(name) === null && findBenchVoice(name) === undefined) return line;
  return `<p><strong>${name}</strong>${match[2]}${line.slice(match[0].length)}`;
}

const STARTS_WITH_RESULT = /^\[\s*(?:—|[^\]<]*:\s*(?:critical\s+)?(?:success|failure))\s*\]/i;
const USUAL_LABEL = /^<p><strong>[^<[:]*<\/strong>\s*\[/;
// A bold name and its [bracket], with room for italics around the name, a
// colon or a (sub-skill) after it, and the bracket inside or outside the bold.
const LOOSE_LABEL =
  /^<p>(<em>)?<strong>(<em>)?([^<[:]+?)\s*:?\s*(\[[^\]<]*\])?\s*(<\/em>)?<\/strong>(<\/em>)?\s*:?\s*(\([^)<]*\))?\s*:?\s*(\[[^\]<]*\])?/;

/**
 * Rewrite other ways of typing a check, like <strong>LOGIC:</strong> [Easy:
 * Success] or <strong>LOGIC [Easy: Success]</strong>, the usual way. Only for
 * a known skill with a result, so ordinary bold prose is left alone.
 */
function tidyLabel(line: string): string {
  if (USUAL_LABEL.test(line)) return line;
  const match = line.match(LOOSE_LABEL);
  if (!match) return line;
  const [whole, emOutside, emInside, name = "", innerBracket, emInsideEnd, emOutsideEnd, subSkill, outerBracket] = match;
  const bracket = innerBracket ?? outerBracket ?? "";
  const label = subSkill ? `${name} ${subSkill}` : name;
  if (skillClass(label) === null || !STARTS_WITH_RESULT.test(bracket)) return line;
  if ((emInside === undefined) !== (emInsideEnd === undefined)) return line;

  let rest = `${innerBracket ? outerBracket ?? "" : ""}${line.slice(whole.length)}`;
  // Italics over the whole line: keep them on what the skill says.
  if (emOutside && !emOutsideEnd) rest = rest.replace(/^(\s*[—–-]\s*)?/, "$1<em>");
  const gap = /^(?:\s|<\/p>)/.test(rest) ? "" : " ";
  return `<p><strong>${label}</strong> ${bracket}${gap}${rest}`;
}

/** Checks separated by <br> in one paragraph each get a paragraph of their own. */
function splitChecks(html: string): string {
  return html.replace(/^<p>(.*<br ?\/?>.*)<\/p>(?=\r?$)/gm, (whole, inner: string) => {
    const parts = inner.split(/<br ?\/?>/);
    if (!parts.every(isBalanced)) return whole;
    const isCheck = parts.map((part) => transformLine(`<p>${part.trim()}</p>`).startsWith('<p class="de-'));
    if (!isCheck.includes(true, 1)) return whole;
    return parts
      .map((part, index) => (index === 0 ? part : isCheck[index] ? `</p>\n<p>${part.trim()}` : `<br>${part}`))
      .join("")
      .replace(/^(.*)$/s, "<p>$1</p>")
      .replace(/^<p>\s*<\/p>\n/, "");
  });
}

/** Whether every tag opened in a piece of a paragraph is closed in it too. */
function isBalanced(html: string): boolean {
  const open: string[] = [];
  for (const [, slash, name = ""] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>/gi)) {
    if (!slash) {
      if (name !== "img") open.push(name);
    } else if (open.pop() !== name) return false;
  }
  return open.length === 0;
}

/**
 * A plain [Tier: Result] bracket right after a skill span gets its color, so
 * already-colored lines that were fixed by hand (or by picking a skill) end up
 * fully colored.
 */
export function colorPlainBracket(line: string): string {
  return line.replace(
    /(<span class="de-skill [^"]*">[^<]*<\/span>\s*)\[([^\]]*)\]/,
    (whole, before: string, inner: string) => {
      const cls = checkClass(inner.trim());
      return cls ? `${before}<span class="de-check ${cls}">[${inner.trim()}]</span>` : whole;
    }
  );
}

export const BLOCK_TAG = /<(p|div|h[1-6]|ul|ol|li|blockquote|hr|table|pre)\b/i;
const ANY_TAG = /<\/?[a-z][^>]*>/i;

/**
 * Pasted prose with no block tags would otherwise render as one unclickable
 * blob. Give each non-empty line its own <p>. Inline markup like <strong> is
 * kept; text with no tags at all is escaped so stray < or & stay literal.
 */
export function wrapPlainText(input: string): string {
  const text = input.replace(/\r\n?/g, "\n");
  if (BLOCK_TAG.test(text)) return input;
  const escape = !ANY_TAG.test(text);
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => `<p>${escape ? markdownBold(escapeHtml(line)) : line}</p>`)
    .join("\n");
}

/** Drafts from Discord or Markdown editors mark bold as **like this**. */
function markdownBold(text: string): string {
  return text.replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>");
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// An uncoloured paragraph that opens with an ALL-CAPS label (bold or not)
// followed by a [bracket] or dash — almost certainly a check we missed.
const BOLD_LABEL = /^\s*<p>\s*<(strong|b)>([^<]{2,60})<\/\1>\s*(\[|—|–|-\s)/;
const BARE_LABEL = /^\s*<p>\s*([A-Z][A-Z/' -]{2,40}?)\s*(\[[^\]]*\]|<strong>\[|—)/;

// A coloured skill whose [bracket] was left uncoloured (no Success/Failure).
const PLAIN_BRACKET = /class="de-skill[^"]*">[^<]*<\/span>\s*\[/;

/**
 * If a line looks like a skill check that wasn't coloured, say why in plain
 * words; otherwise null.
 */
export function diagnoseLine(line: string): string | null {
  const labelIssue = diagnoseColoredLabel(line);
  if (labelIssue !== null) return labelIssue;

  const colorIssue = diagnoseCheckColor(line);
  if (colorIssue !== null) return colorIssue;

  if (PLAIN_BRACKET.test(line) && !/\[—\]/.test(line)) {
    return bracketMessage(line.match(/<\/span>\s*\[([^\]]*)\]/)?.[1] ?? "");
  }

  const bold = line.match(BOLD_LABEL);
  const rawLabel = bold ? bold[2] : line.match(BARE_LABEL)?.[1];
  if (!rawLabel) return null;
  const letters = rawLabel.replace(/[^A-Za-z]/g, "");
  if (letters.length < 3 || letters !== letters.toUpperCase()) return null;

  const name = rawLabel.trim();
  const isSkill = skillClass(name) !== null;
  const isVoice = !isSkill && findBenchVoice(name) !== undefined;
  if (!isSkill && !isVoice) return unknownNameMessage(name);

  if (!bold) return `${name} needs to be bold: wrap it in <strong>.`;
  if (bold[1] === "b") return `Use <strong> instead of <b> around ${name}.`;
  return isSkill
    ? `${name} needs a check bracket right after it, like [Easy: Success].`
    : `${name} needs a ruling bracket right after it, like [Sustained].`;
}

/**
 * The label text on this line if it's an ALL-CAPS name the formatter doesn't
 * know (a likely typo), so the editor can underline it. Otherwise null.
 */
export function misspeltLabel(line: string): string | null {
  const colored = line.match(COLORED_LABEL);
  if (colored) {
    const label = (colored[2] ?? "").trim();
    return label && skillClass(label) === null ? label : null;
  }
  const bold = line.match(BOLD_LABEL);
  const raw = bold ? bold[2] : line.match(BARE_LABEL)?.[1];
  if (!raw) return null;
  const letters = raw.replace(/[^A-Za-z]/g, "");
  if (letters.length < 3 || letters !== letters.toUpperCase()) return null;
  const name = raw.trim();
  return skillClass(name) === null && findBenchVoice(name) === undefined ? name : null;
}

/** Line indexes that look like skill checks but weren't auto-coloured. */
export function findUnrecognizedLines(lines: readonly string[]): number[] {
  return lines.flatMap((line, index) => (diagnoseLine(line) === null ? [] : [index]));
}

const COLORED_LABEL = /<span class="de-skill ([a-z-]+)">([^<]*)<\/span>/;

/**
 * The color comes from the class, not the text, so editing an already-colored
 * label (VOLITION → VOLTION) silently keeps the old color. Catch that.
 */
function diagnoseColoredLabel(line: string): string | null {
  const match = line.match(COLORED_LABEL);
  if (!match) return null;
  const cls = match[1];
  const label = (match[2] ?? "").trim();
  if (!label) return null;

  const labelCls = skillClass(label);
  if (labelCls === null) return unknownNameMessage(label);
  if (labelCls === cls) return null;

  const coloredAs = SKILLS.find((skill) => skill.className === cls)?.name ?? cls;
  return `The label says ${label} but it's colored as ${coloredAs}. Pick the skill below to fix it.`;
}

const COLORED_CHECK = /<span class="de-check (success|failure)">\[([^\]]*)\]<\/span>/;

/**
 * The color comes from the class, so a bracket edited from Success to Failure
 * (or recolored by hand) can end up green-but-says-Failure. Only flag it when
 * the bracket clearly says the opposite; free-form wording is left alone.
 */
function diagnoseCheckColor(line: string): string | null {
  const match = line.match(COLORED_CHECK);
  if (!match) return null;
  const coloredAs = match[1];
  const inner = (match[2] ?? "").trim();
  const says = checkClass(inner);
  if (says === null || says === coloredAs) return null;
  return says === "failure"
    ? `[${inner}] is colored green like a Success. Pick Failure below to color it red.`
    : `[${inner}] is colored red like a Failure. Pick Success below to color it green.`;
}

function bracketMessage(bracket: string): string {
  return `[${bracket.trim()}] has no result to color. Write it like [Easy: Success] or [Easy: Failure].`;
}

const KNOWN_NAMES: readonly string[] = [...SKILLS, ...BENCH_VOICES].map((entry) => entry.name);

function unknownNameMessage(name: string): string {
  const guess = closestName(name);
  const base = `"${name}" isn't a skill name the formatter knows.`;
  return guess ? `${base} Did you mean ${guess}?` : base;
}

/** Nearest known name by edit distance, if it's close enough to be a typo. */
function closestName(name: string): string | null {
  const target = name.replace(/[^A-Z/ -]/g, "").trim();
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const candidate of KNOWN_NAMES) {
    const distance = editDistance(target, candidate);
    if (distance < bestDistance) {
      best = candidate;
      bestDistance = distance;
    }
  }
  const allowed = Math.max(1, Math.floor(target.length / 4));
  return bestDistance <= allowed ? best : null;
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j]! + 1, current[j - 1]! + 1, previous[j - 1]! + cost);
    }
    previous = current;
  }
  return previous[b.length]!;
}
