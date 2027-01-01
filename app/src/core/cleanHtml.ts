import createDOMPurify, { type WindowLike } from "dompurify";
import { BLOCK_TAG, recolorDocument, transformDocument, wrapPlainText } from "./transform";

/**
 * Turns HTML from any editor into the plain format AO3 gives you when you
 * paste rich text and press its HTML button: one <p>…</p> per line, with
 * <strong> and <em> instead of classes and inline styles. That's the format
 * the line parser in transform.ts reads.
 */

// Inline tags that are kept, and what they're written as.
const INLINE_TAGS: Record<string, string> = {
  strong: "strong", b: "strong", em: "em", i: "em", u: "u", ins: "ins",
  s: "s", strike: "s", del: "del", sub: "sub", sup: "sup", small: "small", big: "big",
  code: "code", kbd: "kbd", samp: "samp", tt: "tt", var: "var", q: "q", cite: "cite",
  dfn: "dfn", abbr: "abbr", acronym: "acronym",
};
/** Blocks that hold other blocks, kept as they are. */
const CONTAINERS = new Set([
  "blockquote", "ul", "ol", "li", "dl", "dt", "dd", "details", "summary", "figure", "figcaption",
  "table", "caption", "thead", "tbody", "tfoot", "tr", "td", "th",
]);
const ITEMS = new Set(["li", "dt", "dd", "td", "th"]);
/** Blocks that hold one piece of text. */
const TEXT_BLOCKS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "pre"]);
/** Layout blocks: opened up, and any loose text inside becomes a paragraph. */
const WRAPPERS = new Set([
  "div", "section", "article", "main", "header", "footer", "aside", "nav", "center", "address",
]);
const isBlock = (tag: string) => CONTAINERS.has(tag) || TEXT_BLOCKS.has(tag) || WRAPPERS.has(tag) || tag === "hr";
const BLOCK_SELECTOR = [...CONTAINERS, ...TEXT_BLOCKS, ...WRAPPERS, "hr"].join(",");

const ALLOWED_TAGS = [
  ...Object.keys(INLINE_TAGS), ...CONTAINERS, ...TEXT_BLOCKS, ...WRAPPERS, "hr", "br", "a", "img", "span", "font",
];
const KEPT_ATTRIBUTES: Record<string, readonly string[]> = {
  a: ["href", "title"],
  img: ["src", "alt", "title", "width", "height"],
  ol: ["start"],
  td: ["colspan", "rowspan"],
  th: ["colspan", "rowspan"],
};
const ALLOWED_ATTR = ["class", "style", "align", ...new Set(Object.values(KEPT_ATTRIBUTES).flat())];

// Tags that are already in the plain format.
const PLAIN_TAG = new RegExp(
  [
    "</?(?:p|h[1-6]|strong|em|u|s|ins|del|sub|sup|small|blockquote|[uo]l|li)>",
    "<[bh]r ?/?>",
    '<p align="(?:center|right)">',
    '<(?:p|span|div|[uo]l|li) class="de-[\\w -]*">',
    "</(?:span|div|a)>",
    '<a href="https?://[^"<>]*">',
  ].join("|"),
  "g"
);

/** Whether every tag is plain and every paragraph has a line to itself. */
function isPlain(html: string): boolean {
  if (/<[a-z/!?]/i.test(html.replace(PLAIN_TAG, ""))) return false;
  return html
    .split(/\r\n?|\n/)
    .every((line) => !/<\/?p\b/.test(line) || /^<p\b[^>]*>(?:(?!<\/?p\b).)*<\/p>$/.test(line));
}

/**
 * Clean a chapter before it's formatted. Chapters already in the plain format
 * come back unchanged. Outside a browser, pass in a window to read HTML with.
 */
export function cleanHtml(input: string, view: WindowLike = window): string {
  const html = wrapPlainText(input);
  if (isPlain(html)) return input;

  const page = new view.DOMParser().parseFromString(html, "text/html");
  const sheets = Array.from(page.querySelectorAll("style"), (style) => style.textContent ?? "");
  const body = createDOMPurify(view).sanitize(page.body ?? "", { ALLOWED_TAGS, ALLOWED_ATTR, RETURN_DOM: true });
  if (!body) return "";
  return new Cleaner(readClassStyles(sheets.join("\n"))).clean(body);
}

// Parts of a full page that AO3 doesn't take.
const PAGE_TAG = /<(?:!doctype|html|head|body|style|link|meta|title)\b/i;

/** Color a chapter from any editor, for a file or text that was just opened. */
export function formatChapter(html: string, view?: WindowLike): string {
  return transformDocument(cleanHtml(html, view));
}

/**
 * Color work that's already in the HTML box, without undoing what the writer
 * did by hand. A full page is cleaned. Otherwise only lines that turn out to be
 * checks are, so classes the writer added elsewhere stay.
 */
export function formatEdited(html: string, keepAsIs: ReadonlySet<string> = new Set(), view?: WindowLike): string {
  return recolorDocument(PAGE_TAG.test(html) ? cleanHtml(html, view) : html, keepAsIs)
    .split("\n")
    .map((line) => {
      if (!line.includes("[") || keepAsIs.has(line.trim()) || isPlain(line)) return line;
      const formatted = formatChapter(line, view);
      return /class="de-(?:skill|voice)/.test(formatted) ? formatted : line;
    })
    .join("\n");
}

/** What to put in the HTML box for pasted text, or null to paste it as it is. */
export function formatPasted(text: string, view?: WindowLike): string | null {
  const isChapter = PAGE_TAG.test(text) || BLOCK_TAG.test(text);
  return isChapter && !isPlain(text) ? formatChapter(text, view) : null;
}

/** "c1" or "span.s1" → its declarations, for editors that bold with a class. */
function readClassStyles(css: string): Map<string, string> {
  const styles = new Map<string, string>();
  for (const [, selectors = "", declarations = ""] of css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    for (const selector of selectors.split(",")) {
      const key = selector.trim().match(/^([a-z][a-z0-9]*)?\.([\w-]+)$/i);
      if (!key) continue;
      const name = key[1] ? `${key[1].toLowerCase()}.${key[2]}` : key[2]!;
      styles.set(name, `${styles.get(name) ?? ""};${declarations}`);
    }
  }
  return styles;
}

/** A piece of a paragraph and the tags around it, outermost first. */
interface Run {
  html: string;
  tags: readonly string[];
}
const LINE_BREAK = "<br>";

class Cleaner {
  private readonly lines: string[] = [];
  private runs: Run[] = [];
  /** Inside a list item or table cell, loose text doesn't need its own <p>. */
  private inItem = false;

  constructor(private readonly classStyles: Map<string, string>) {}

  clean(body: Node): string {
    this.readChildren(body, []);
    this.endParagraphs();
    return this.lines.join("\n");
  }

  private readChildren(parent: Node, tags: readonly string[]) {
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 3) this.runs.push({ html: escapeText(node.textContent ?? ""), tags });
      else if (node.nodeType === 1) this.readElement(node as Element, tags);
    }
  }

  private readElement(element: Element, outerTags: readonly string[]) {
    const tag = element.tagName.toLowerCase();
    if (tag === "br") {
      this.runs.push({ html: LINE_BREAK, tags: outerTags });
    } else if (tag === "img") {
      this.runs.push({ html: openTag(element, tag), tags: outerTags });
    } else if (isBlock(tag)) {
      this.endParagraphs();
      this.readBlock(element, tag, outerTags);
    } else {
      this.readChildren(element, this.tagsFor(element, tag, outerTags));
    }
  }

  private readBlock(element: Element, tag: string, outerTags: readonly string[]) {
    if (tag === "hr") {
      this.lines.push("<hr>");
      return;
    }
    const tags = this.tagsFor(element, tag, outerTags);
    const isWrapper = WRAPPERS.has(tag);
    const isWorkskinDiv = isWrapper && keptClass(element) !== "";
    const hasBlocks = element.querySelector(BLOCK_SELECTOR) !== null;
    const align = this.alignment(element, tag);

    if (hasBlocks) {
      const keep = CONTAINERS.has(tag) || isWorkskinDiv;
      const name = isWrapper ? "div" : tag;
      if (keep) this.lines.push(openTag(element, name));
      const wasInItem = this.inItem;
      this.inItem = ITEMS.has(tag) || (wasInItem && !CONTAINERS.has(tag));
      this.readChildren(element, tags);
      this.endParagraphs();
      this.inItem = wasInItem;
      if (keep) this.lines.push(`</${name}>`);
      return;
    }

    this.readChildren(element, tags);
    if (isWrapper || tag === "p") {
      const name = isWorkskinDiv ? "div" : "p";
      this.endParagraphs(openTag(element, name, align), `</${name}>`);
      return;
    }
    const html = joinRuns(this.runs, tag === "pre");
    this.runs = [];
    if (html !== "" || tag === "td" || tag === "th") this.lines.push(`${openTag(element, tag, align)}${html}</${tag}>`);
  }

  /** Write out the text read so far. Blank lines (<br><br>) split paragraphs. */
  private endParagraphs(open = this.inItem ? "" : "<p>", close = this.inItem ? "" : "</p>") {
    const runs = this.runs;
    this.runs = [];
    let paragraph: Run[] = [];
    const end = () => {
      const html = joinRuns(paragraph);
      if (html !== "") this.lines.push(`${open}${html}${close}`);
      paragraph = [];
    };
    runs.forEach((run, index) => {
      const next = runs.slice(index + 1).find(({ html }) => html.trim() !== "");
      if (run.html === LINE_BREAK && next?.html === LINE_BREAK) end();
      else paragraph.push(run);
    });
    end();
  }

  /** The tags around an element's text, turning formatting set by styles into tags. */
  private tagsFor(element: Element, tag: string, outerTags: readonly string[]): string[] {
    const style = this.styleOf(element, tag);
    const tags = [...outerTags];
    const set = (name: string, on: boolean | null) => {
      const index = tags.indexOf(name);
      if (on === true && index === -1) tags.push(name);
      else if (on === false && index !== -1) tags.splice(index, 1);
    };

    const own = INLINE_TAGS[tag];
    if (own) set(own, true);
    if (tag === "a" && element.hasAttribute("href")) tags.push(openTag(element, tag).slice(1, -1));
    if (tag === "span" && isKeptSpan(element)) tags.push(openTag(element, tag).slice(1, -1));

    // Headings are bold by default, so a bold style on one says nothing.
    const weight = /^h[1-6]$/.test(tag) ? undefined : property(style, "font-weight");
    if (weight) set("strong", /^(bold|bolder|[6-9]00)$/.test(weight) ? true : /^(normal|[1-5]00)$/.test(weight) ? false : null);
    const slant = property(style, "font-style");
    if (slant) set("em", /^(italic|oblique)/.test(slant) ? true : slant === "normal" ? false : null);
    const decoration = `${property(style, "text-decoration") ?? ""} ${property(style, "text-decoration-line") ?? ""}`;
    const script = property(style, "vertical-align");
    if (script === "super") set("sup", true);
    if (script === "sub") set("sub", true);
    if (/line-through/.test(decoration) && !tags.includes("del")) set("s", true);
    // Links are underlined already.
    if (/underline/.test(decoration) && !element.closest("a") && !element.querySelector("a")) set("u", true);
    return tags;
  }

  private alignment(element: Element, tag: string): string {
    const align = property(this.styleOf(element, tag), "text-align") ?? element.getAttribute("align")?.toLowerCase();
    if (align === "center" || align === "right") return align;
    return element.closest("center") ? "center" : "";
  }

  private styleOf(element: Element, tag: string): string {
    const fromClasses = Array.from(element.classList).flatMap((name) => [
      this.classStyles.get(name) ?? "",
      this.classStyles.get(`${tag}.${name}`) ?? "",
    ]);
    return [...fromClasses, element.getAttribute("style") ?? ""].join(";");
  }
}

/** The last value set for a CSS property, in lower case. */
function property(style: string, name: string): string | undefined {
  const values = [...style.matchAll(new RegExp(`(?:^|;)\\s*${name}\\s*:([^;]*)`, "gi"))];
  return values[values.length - 1]?.[1]?.replace(/!important/i, "").trim().toLowerCase();
}

/** Only the workskin's own classes survive: de-… and the choices in its lists. */
function keptClass(element: Element): string {
  const names = Array.from(element.classList);
  const isWorkskin = names.some((name) => name.startsWith("de-")) || element.matches(".de-choices > li");
  return isWorkskin ? names.join(" ") : "";
}

/** Spans do nothing without a class, except where the workskin styles them. */
function isKeptSpan(element: Element): boolean {
  return keptClass(element) !== "" || element.matches(".de-alert > span");
}

function openTag(element: Element, tag: string, align = ""): string {
  const attributes: [string, string][] = [["class", keptClass(element)], ["align", align]];
  for (const name of KEPT_ATTRIBUTES[tag] ?? []) attributes.push([name, element.getAttribute(name) ?? ""]);
  const written = attributes
    .filter(([, value]) => value !== "")
    .map(([name, value]) => ` ${name}="${escapeText(value).replace(/"/g, "&quot;")}"`);
  return `<${tag}${written.join("")}>`;
}

/**
 * Write runs as HTML on one line. Neighbours share their tags, so a name an
 * editor split in two (<b>LO</b><b>GIC</b>) comes out whole.
 */
function joinRuns(runs: readonly Run[], keepSpaces = false): string {
  const trimmed = keepSpaces ? [...runs] : collapseSpaces(runs);
  let html = "";
  let open: readonly string[] = [];
  for (const { html: text, tags: wanted } of [...trimmed, { html: "", tags: [] }]) {
    let shared = 0;
    while (shared < open.length && wanted.includes(open[shared]!)) shared++;
    // Tags that stay open go first, so bold inside italics stays inside them.
    const tags = [...open.slice(0, shared), ...wanted.filter((tag) => !open.slice(0, shared).includes(tag))];
    html += open.slice(shared).reverse().map((tag) => `</${tag.split(" ")[0]}>`).join("");
    html += tags.slice(shared).map((tag) => `<${tag}>`).join("") + text;
    open = tags;
  }
  return html;
}

// Ordinary whitespace only: a no-break space was put there on purpose.
const SPACES = /[ \t\r\n\f]+/g;

/** Line breaks and indents in the source are only spaces on the page. */
function collapseSpaces(runs: readonly Run[]): Run[] {
  const kept: Run[] = [];
  for (const { html, tags } of runs) {
    const previous = kept[kept.length - 1]?.html ?? LINE_BREAK;
    if (html === LINE_BREAK && kept.length === 0) continue;
    let text = html.startsWith("<img") ? html : html.replace(SPACES, " ");
    if (/ $|^<br>$/.test(previous)) text = text.replace(/^ /, "");
    if (text !== "") kept.push({ html: text, tags });
  }
  // Nothing but spaces or breaks at the end, and blank paragraphs are dropped.
  while (kept.length > 0) {
    const last = kept.pop()!;
    const html = last.html === LINE_BREAK ? "" : last.html.trimEnd();
    if (html === "") continue;
    kept.push({ ...last, html });
    break;
  }
  return kept;
}

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
