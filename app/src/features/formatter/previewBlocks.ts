/** A clickable piece of the preview and the HTML source line it came from. */
export interface PreviewBlock {
  element: Element;
  line: number;
}

const LINE_ATTRIBUTE = "data-source-line";
const OPENING_TAG = /<([a-z][^\s<>/]*)(?=[\s>/]|$)/gi;
// Parts of a full page that aren't chapter text. Its stylesheets would also
// restyle the whole app, e.g. with a max-width on body.
const PAGE_ONLY = "style, link, meta, title, base, script";
// Wrappers are opened up, so the lines inside them can be picked one by one.
const WRAPPERS = "div, blockquote, section, article, main, center";
const BLOCKS = `${WRAPPERS}, p, h1, h2, h3, h4, h5, h6, ul, ol, table, pre, hr`;

/**
 * Show the HTML source in the preview. Every tag is labelled with its line
 * before parsing, because the parser drops some tags (html, head, body) and
 * nests others, so the lines can't be worked out by counting afterwards.
 */
export function renderPreview(preview: HTMLElement, html: string): PreviewBlock[] {
  const labelled = html
    .split("\n")
    .map((line, index) => line.replace(OPENING_TAG, `<$1 ${LINE_ATTRIBUTE}=${index} `))
    .join("\n");

  // A separate document, so nothing in it takes effect before it's cleaned.
  const root = document.implementation.createHTMLDocument("").createElement("div");
  root.innerHTML = labelled;
  root.querySelectorAll(PAGE_ONLY).forEach((element) => element.remove());

  const blocks = collectBlocks(root);
  root.querySelectorAll(`[${LINE_ATTRIBUTE}]`).forEach((element) => element.removeAttribute(LINE_ATTRIBUTE));
  preview.replaceChildren(...root.childNodes);
  return blocks;
}

function collectBlocks(parent: Element): PreviewBlock[] {
  return Array.from(parent.children).flatMap((element) => {
    const isWrapper = element.matches(WRAPPERS) && Array.from(element.children).some((child) => child.matches(BLOCKS));
    if (isWrapper) return collectBlocks(element);
    const line = element.getAttribute(LINE_ATTRIBUTE);
    return line === null ? [] : [{ element, line: Number(line) }];
  });
}
