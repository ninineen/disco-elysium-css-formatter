import { JSDOM } from "jsdom";
import { cleanHtml, formatEdited, formatPasted } from "./cleanHtml";
import { findUnrecognizedLines, transformDocument } from "./transform";

const { window } = new JSDOM("");
const clean = (html: string) => cleanHtml(html, window);

const PLAIN = [
  "<p>The kettle clicks off.</p>",
  "<p><strong>LOGIC</strong> [Easy: Success] — <em>It was plugged in.</em></p>",
  "<p><strong>HALF-LIGHT</strong> [—] — <em>Unplug it.</em></p>",
  "<p>Nobody <em>claps</em>.</p>",
].join("\n");

// Made-up samples, each in the shape that editor exports.
const EXPORTS = {
  "Obsidian, with colored spans": `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Kettle</title>
<style>
    @page { margin: 2cm; }
    body { max-width: 700px; }
    @media print { h1 { page-break-after: avoid; } }
</style>
</head>
<body>
<div class="scene-block">
<p dir="auto">The kettle clicks off.</p>
<p dir="auto"><strong><span class="scc" style="--scc: #2A7B9B">LOGIC</span></strong> <span class="scc scc-result" style="--scc: #109352">[Easy: Success]</span> — <em>It was plugged in.</em></p>
<p dir="auto"><strong><span class="scc" style="--scc: #D32F2F">HALF-LIGHT</span></strong> <span class="scc scc-result" style="--scc: var(--text-normal)">[—]</span> — <em>Unplug it.</em></p>
<p dir="auto">Nobody <em>claps</em>.</p>
</div>
</body>
</html>`,

  "Google Docs, downloaded as a web page":
    '<html><head><meta content="text/html; charset=UTF-8" http-equiv="content-type"><style type="text/css">' +
    "@import url(https://example.com/fonts.css);.c0{color:#000000;font-weight:400;text-decoration:none;font-style:normal}" +
    ".c1{font-weight:700}.c2{font-style:italic}.c3{padding-top:0pt;text-align:left}</style></head>" +
    '<body class="c9 doc-content"><p class="c3"><span class="c0">The kettle clicks off.</span></p>' +
    '<p class="c3 c4"><span class="c0"></span></p>' +
    '<p class="c3"><span class="c1">LOGIC</span><span class="c0">&nbsp;[Easy: Success] &mdash; </span><span class="c2">It was plugged in.</span></p>' +
    '<p class="c3"><span class="c1">HALF-</span><span class="c1">LIGHT</span><span class="c0">&nbsp;[&mdash;] &mdash; </span><span class="c2">Unplug it.</span></p>' +
    '<p class="c3"><span class="c0">Nobody </span><span class="c2">claps</span><span class="c0">.</span></p></body></html>',

  "Google Docs, copied": `<meta charset='utf-8'><b style="font-weight:normal;" id="docs-internal-guid-1"><p dir="ltr" style="line-height:1.38;"><span style="font-weight:400;font-style:normal;">The kettle clicks off.</span></p><br /><p dir="ltr"><span style="font-weight:700;font-style:normal;">LOGIC</span><span style="font-weight:400;"> [Easy: Success] — </span><span style="font-weight:400;font-style:italic;">It was plugged in.</span></p><p dir="ltr"><span style="font-weight:700;">HALF-LIGHT</span><span style="font-weight:400;"> [—] — </span><span style="font-style:italic;">Unplug it.</span></p><p dir="ltr"><span>Nobody </span><span style="font-style:italic;">claps</span><span>.</span></p></b>`,

  "Scrivener on a Mac": `<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">
<html>
<head>
<meta name="Generator" content="Cocoa HTML Writer">
<style type="text/css">
p.p1 {margin: 0.0px 0.0px 0.0px 0.0px; text-indent: 36.0px; font: 12.0px Palatino}
p.p2 {margin: 0.0px 0.0px 0.0px 0.0px; min-height: 16.0px}
span.s1 {font-kerning: none}
</style>
</head>
<body>
<p class="p1"><span class="s1">The kettle clicks off.</span></p>
<p class="p2"><span class="s1"></span><br></p>
<p class="p1"><span class="s1"><b>LOGIC</b> [Easy: Success] — <i>It was plugged in.</i></span></p>
<p class="p1"><span class="s1"><b>HALF-LIGHT</b> [—] — <i>Unplug it.</i></span></p>
<p class="p1"><span class="s1">Nobody <i>claps</i>.</span></p>
</body>
</html>`,

  "Word, saved as a web page": `<html xmlns:o="urn:schemas-microsoft-com:office:office">
<head><!--[if gte mso 9]><xml><o:x>1</o:x></xml><![endif]--><style><!-- p.MsoNormal {margin:0cm;} --></style></head>
<body lang=EN-GB><div class=WordSection1>
<p class=MsoNormal><span lang=EN-US>The kettle
clicks off.<o:p></o:p></span></p>
<p class=MsoNormal><o:p>&nbsp;</o:p></p>
<p class=MsoNormal><b><span lang=EN-US>LOGIC</span></b><span lang=EN-US> [Easy:
Success] — <i>It was plugged in.</i><o:p></o:p></span></p>
<p class=MsoNormal><b>HALF-LIGHT</b> [—] — <i>Unplug it.</i></p>
<p class=MsoNormal>Nobody <i>claps</i>.</p>
</div></body></html>`,

  "a <div> for each paragraph, indented": `<div>
  <div>The kettle clicks off.</div>
  <div>
    <b>LOGIC</b> [Easy: Success] — <i>It was plugged in.</i>
  </div>
  <div><b>HALF-LIGHT</b> [—] — <i>Unplug it.</i></div>
  <div>Nobody <i>claps</i>.</div>
</div>`,

  "blank lines made with <br>":
    "<div>The kettle clicks off.<br><br><b>LOGIC</b> [Easy: Success] — <i>It was plugged in.</i><br>\n<br>" +
    "<b>HALF-LIGHT</b> [—] — <i>Unplug it.</i><br><br>Nobody <i>claps</i>.</div>",
};

describe("ways of writing the same check", () => {
  const RESULT = "[Easy: Success]";
  const SAID = "It was plugged in.";
  const LOGIC = `<p><strong>LOGIC</strong> ${RESULT} — ${SAID}</p>`;
  const colored = (name: string, said = ` — ${SAID}`, skill = "logic") =>
    `<p class="de-convo"><span class="de-skill ${skill}">${name}</span> <span class="de-check success">${RESULT}</span>${said}</p>`;
  const DRAMA = colored("DRAMA", " — Bravo.", "drama");

  it.each([
    ["AO3's own format", LOGIC, colored("LOGIC")],
    ["space inside the bold", LOGIC.replace("LOGIC", "LOGIC "), colored("LOGIC ")],
    ["two paragraphs on one line", `${LOGIC}<p><strong>DRAMA</strong> ${RESULT} — Bravo.</p>`, `${colored("LOGIC")}\n${DRAMA}`],
    ["checks separated by <br>", LOGIC.replace("</p>", `<br /><strong>DRAMA</strong> ${RESULT} — Bravo.</p>`), `${colored("LOGIC")}\n${DRAMA}`],
    ["spaces before the paragraph", `   ${LOGIC}`, colored("LOGIC")],
    ["spaces after the paragraph", `${LOGIC}   `, colored("LOGIC")],
    ["a paragraph split over two lines", LOGIC.replace("— ", "—\n"), colored("LOGIC")],
    ["Windows line endings", `${LOGIC}\r\n<p>Hi.</p>`, `${colored("LOGIC")}\n<p>Hi.</p>`],
    ["<b>", LOGIC.replace(/strong/g, "b"), colored("LOGIC")],
    ["a colon after the name", LOGIC.replace("</strong>", "</strong>:"), colored("LOGIC")],
    ["a colon inside the bold", LOGIC.replace("LOGIC", "LOGIC:"), colored("LOGIC")],
    ["a class on the paragraph", LOGIC.replace("<p>", '<p class="x">'), colored("LOGIC")],
    ["dir on the paragraph", LOGIC.replace("<p>", '<p dir="ltr">'), colored("LOGIC")],
    ["tags on their own lines", `<p>\n  <strong>LOGIC</strong>\n  ${RESULT} — ${SAID}\n</p>`, colored("LOGIC")],
    ["a <div> paragraph", LOGIC.replace(/p>/g, "div>"), colored("LOGIC")],
    ["bold from a styled span", LOGIC.replace("<strong>", '<span style="font-weight:bold">').replace("</strong>", "</span>"), colored("LOGIC")],
    ["bold inside italics", LOGIC.replace("<strong>LOGIC</strong>", "<em><strong>LOGIC</strong></em>"), colored("LOGIC")],
    ["italics over the whole line", `<p><em><strong>LOGIC</strong> ${RESULT} — ${SAID}</em></p>`, colored("LOGIC", ` — <em>${SAID}</em>`)],
    ["the bracket inside the bold", `<p><strong>LOGIC ${RESULT}</strong> — ${SAID}</p>`, colored("LOGIC")],
    ["the name in Title Case", LOGIC.replace("LOGIC", "Logic"), colored("Logic")],
    ["the sub-skill outside the bold", `<p><strong>PERCEPTION</strong> (Sight) ${RESULT} — ${SAID}</p>`, colored("PERCEPTION (Sight)", undefined, "perception")],
  ])("colors a check with %s", (_way, html, expected) => {
    const result = transformDocument(clean(html));

    expect(result).toBe(expected);
    expect(findUnrecognizedLines(result.split("\n"))).toEqual([]);
  });

  it.each([
    "<p><strong>Logic</strong> [sic] is what he called it.</p>",
    "<p><strong>Logic</strong> — who had lost every roll — said nothing.</p>",
    "<p><strong>Logic:</strong> the art of being right too late.</p>",
    "<p><strong>Limbic system</strong> failure, the doctor says.</p>",
    "<p><strong>Kim:</strong> [Easy: Success] is not a greeting.</p>",
    "<p>He tried <strong>Logic</strong> [Easy: Success] and then the door.</p>",
    "<p><em><strong>Empathy</strong></em> is free.</p>",
    "<p><strong>Authority is earned [Easy: Success]</strong></p>",
    "<p>One line.<br /><strong>Logic</strong> is on the next one.</p>",
  ])("leaves prose that only looks like a check alone: %s", (html) => {
    expect(transformDocument(clean(html))).toBe(html);
  });
});

describe("cleanHtml", () => {
  it.each(Object.entries(EXPORTS))("turns HTML from %s into AO3's plain format", (_editor, html) => {
    const result = clean(html).replace(/\u00a0/g, " ");

    expect(result).toBe(PLAIN);
  });

  it.each(Object.entries(EXPORTS))("gets every check colored in HTML from %s", (_editor, html) => {
    const result = transformDocument(clean(html));

    expect(result).toContain('<span class="de-skill logic">LOGIC</span> <span class="de-check success">[Easy: Success]</span>');
    expect(result).toContain('<span class="de-skill half-light">HALF-LIGHT</span> [—] — ');
  });

  it.each([
    ["a plain chapter", PLAIN],
    ["Windows line endings and blank lines", PLAIN.replace(/\n/g, "\r\n\r\n")],
    ["a colored chapter", transformDocument(PLAIN)],
    ["plain text", "LOGIC [Easy: Success] — It was < plugged in.\n\nNobody claps."],
    ["headings, lists, breaks and entities", "<h3>One</h3>\n<hr />\n<ul>\n<li>A</li>\n</ul>\n<p>A&nbsp;&mdash;<br />B</p>"],
  ])("returns %s unchanged", (_kind, html) => {
    expect(clean(html)).toBe(html);
  });

  it("keeps workskin classes and drops the rest", () => {
    const html =
      '<ol class="de-choices fancy">\n<li class="selected">Leave</li>\n</ol>\n<p class="mine de-convo" id="x"><span class="de-skill logic" style="color:red">LOGIC</span> <span class="pen">[Easy: Success]</span></p>\n<p class="de-alert money"><span id="y">+5 réal</span></p>\n<p class="mine">Hi.</p>';

    expect(clean(html)).toBe(
      '<ol class="de-choices fancy">\n<li class="selected">Leave</li>\n</ol>\n<p class="mine de-convo"><span class="de-skill logic">LOGIC</span> [Easy: Success]</p>\n<p class="de-alert money"><span>+5 réal</span></p>\n<p>Hi.</p>'
    );
  });

  it("keeps headings, quotes, lists, links, images and centering", () => {
    const html =
      '<h2 class="t" style="font-weight:700">One</h2><blockquote class="q"><p>A</p>loose</blockquote><ul><li><span>B</span></li></ul>' +
      '<p style="text-align: center">* * *</p><p><a class="l" href="https://example.com/?a=1&amp;b=2"><u>link</u></a> <img src="https://example.com/a.png" alt="A cat" class="i"></p>';

    expect(clean(html)).toBe(
      [
        "<h2>One</h2>",
        "<blockquote>",
        "<p>A</p>",
        "<p>loose</p>",
        "</blockquote>",
        "<ul>",
        "<li>B</li>",
        "</ul>",
        '<p align="center">* * *</p>',
        '<p><a href="https://example.com/?a=1&amp;b=2"><u>link</u></a> <img src="https://example.com/a.png" alt="A cat"></p>',
      ].join("\n")
    );
  });

  const STYLES = [
    ["bold", "font-weight: 700", "strong"],
    ["italics", "font-style: italic", "em"],
    ["underline", "text-decoration: underline", "u"],
    ["strikethrough", "text-decoration: line-through", "s"],
    ["superscript", "vertical-align: super", "sup"],
    ["subscript", "vertical-align: sub", "sub"],
  ] as const;

  it.each(STYLES)("keeps %s set by an inline style", (_name, style, tag) => {
    expect(clean(`<p>A <span style="${style}">B</span> C</p>`)).toBe(`<p>A <${tag}>B</${tag}> C</p>`);
  });

  it.each(STYLES)("keeps %s set by a class", (_name, style, tag) => {
    const html = `<style>.c1, .c2 { color: red; ${style} }</style><p>A <span class="c2">B</span> C</p>`;

    expect(clean(html)).toBe(`<p>A <${tag}>B</${tag}> C</p>`);
  });

  const MIXED = "<em>It was <strong>never</strong> plugged <u>in</u>.</em> Oh. <strong>Oh <em>no</em>.</strong>";
  const MIXED_LINE = `<p><strong>LOGIC</strong> [Easy: Failure] — ${MIXED}</p>`;
  const span = (style: string, text: string) => `<span style="${style}">${text}</span>`;
  const BOLD = "font-weight:700;font-style:normal";
  const ITALIC = "font-weight:400;font-style:italic";
  const BOTH = "font-weight:700;font-style:italic";

  it.each([
    [
      "nested tags",
      '<p dir="auto"><b><span class="x">LOGIC</span></b> <span class="x">[Easy: Failure]</span> — ' +
        "<i>It was <b>never</b> plugged <u>in</u>.</i> Oh. <b>Oh <i>no</i>.</b></p>",
    ],
    [
      "a styled span for each piece",
      `<p>${span(BOLD, "LOGIC")}${span("", " [Easy: Failure] — ")}${span(ITALIC, "It was ")}${span(BOTH, "never")}` +
        `${span(ITALIC, " plugged ")}${span(`${ITALIC};text-decoration:underline`, "in")}${span(ITALIC, ".")}` +
        `${span("", " Oh. ")}${span(BOLD, "Oh ")}${span(BOTH, "no")}${span(BOLD, ".")}</p>`,
    ],
    [
      "styled spans inside each other",
      `<p>${span("font-weight:bold", "LOGIC")} [Easy: Failure] — ` +
        `${span("font-style:italic", `It was ${span("font-weight:bold", "never")} plugged ${span("text-decoration:underline", "in")}.`)}` +
        ` Oh. ${span("font-weight:bold", `Oh ${span("font-style:italic", "no")}.`)}</p>`,
    ],
  ])("keeps bold inside italics and the other way round, written as %s", (_kind, html) => {
    const result = clean(html);

    expect(result).toBe(MIXED_LINE);
    expect(transformDocument(result)).toBe(
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> ' +
        `<span class="de-check failure">[Easy: Failure]</span> — ${MIXED}</p>`
    );
  });

  it("keeps overlapping bold and italics", () => {
    const html = `<p>${span(BOLD, "A ")}${span(BOTH, "B")}${span(ITALIC, " C")}</p>`;

    expect(clean(html)).toBe("<p><strong>A <em>B</em></strong><em> C</em></p>");
  });

  it("keeps centering set by a class, and formatting set on a whole paragraph", () => {
    const html =
      '<style>p.mid { text-align: center } .it { font-style: italic }</style><p class="mid">* * *</p>' +
      '<p class="it">A <span style="font-style: normal">B</span></p>';

    expect(clean(html)).toBe('<p align="center">* * *</p>\n<p><em>A </em>B</p>');
  });

  it("keeps single line breaks and nested lists", () => {
    const html = '<p class="x">A<br>B</p><ul class="x"><li>C<ul><li>D</li></ul></li></ul>';

    expect(clean(html)).toBe("<p>A<br>B</p>\n<ul>\n<li>\nC\n<ul>\n<li>D</li>\n</ul>\n</li>\n</ul>");
  });

  it("keeps the text inside tags AO3 doesn't have", () => {
    const html = "<p>A <mark>B</mark> <custom-tag>C</custom-tag></p><form>D <button>E</button></form>";

    expect(clean(html)).toBe("<p>A B C</p>\n<p>D E</p>");
  });

  it("removes code", () => {
    const html =
      '<p onclick="go()">Hi<script>go()</script> <img src="x" onerror="go()"> <a href="javascript:go()">there</a></p>';

    expect(clean(html)).not.toMatch(/go\(\)|script|onerror|onclick/);
  });

  it("keeps escaped characters escaped", () => {
    expect(clean('<p class="x">1 &lt; 2 &amp;amp; 3</p>')).toBe("<p>1 &lt; 2 &amp;amp; 3</p>");
  });

  it("separates paragraphs that share a line with something else", () => {
    expect(clean("  <p>A</p><p>B</p><hr>")).toBe("<p>A</p>\n<p>B</p>\n<hr>");
  });
});

describe("formatEdited", () => {
  const format = (html: string, keepAsIs?: ReadonlySet<string>) => formatEdited(html, keepAsIs, window);
  const COLORED = transformDocument(PLAIN);
  const OBSIDIAN = EXPORTS["Obsidian, with colored spans"];

  it("cleans and colors a full page", () => {
    expect(format(OBSIDIAN)).toBe(COLORED);
  });

  it("keeps every check colored after the head of a page is deleted by hand", () => {
    const body = OBSIDIAN.slice(OBSIDIAN.indexOf('<div class="scene-block">'), OBSIDIAN.indexOf("</body>"));

    const checks = (html: string) => html.split("\n").filter((line) => line.includes("de-skill"));
    expect(checks(format(body))).toEqual(checks(COLORED));
  });

  it("leaves classes and styles the writer added by hand", () => {
    const html = `${COLORED}\n<p class="mine">Hi [sic].</p>\n<p><span class="de-skill logic" id="x">LOGIC</span> [—]</p>`;

    expect(format(html)).toContain('<p class="mine">Hi [sic].</p>');
    expect(format(COLORED)).toBe(COLORED);
  });

  it("leaves lines marked as not a check", () => {
    const line = '<p dir="auto"><b>LOGIC</b> [Easy: Success] — Hm.</p>';

    expect(format(line)).toContain("de-skill");
    expect(format(line, new Set([line]))).toBe(line);
  });
});

describe("formatPasted", () => {
  it.each(Object.entries(EXPORTS))("cleans and colors a chapter pasted from %s", (_editor, html) => {
    expect(formatPasted(html, window)?.replace(/\u00a0/g, " ")).toBe(transformDocument(PLAIN));
  });

  it.each([
    ["plain text", "LOGIC [Easy: Success] — Hm."],
    ["a piece of a line", '<span class="x">Hm</span>'],
    ["HTML that's already plain", PLAIN],
  ])("pastes %s as it is", (_kind, text) => {
    expect(formatPasted(text, window)).toBeNull();
  });
});
