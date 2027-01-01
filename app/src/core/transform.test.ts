import {
  diagnoseLine,
  findUnrecognizedLines,
  misspeltLabel,
  recolorDocument,
  transformDocument,
  wrapPlainText,
} from "./transform";
import { highlightLine, markTypo } from "./highlightHtml";
import { clearFormatting } from "./blockEdit";

describe("wrapPlainText", () => {
  describe("input that already has block structure", () => {
    it.each([
      ["<p>", "<p>Harry wakes.</p>"],
      ["<div>", "<div>Harry wakes.</div>"],
      ["<h3>", "<h3>THE INTELLECT DELEGATION</h3>"],
      ["<blockquote>", "<blockquote>Quote</blockquote>"],
      ["<li>", "<ul><li>One</li></ul>"],
      ["<pre>", "<pre>code</pre>"],
      ["self-closing <hr/>", "Before\n<hr/>\nAfter"],
      ["upper-case <P>", "<P>Shouting tags</P>"],
    ])("returns %s input byte-for-byte unchanged", (_label, input) => {
      const result = wrapPlainText(input);

      expect(result).toBe(input);
    });

    it("keeps Windows line endings in HTML it does not touch", () => {
      const input = "<p>One</p>\r\n<p>Two</p>";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>One</p>\r\n<p>Two</p>");
    });
  });

  describe("plain prose", () => {
    it("puts each line in its own paragraph", () => {
      const input = "Harry wakes.\nKim waits.";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>Harry wakes.</p>\n<p>Kim waits.</p>");
    });

    it("drops blank and whitespace-only lines between paragraphs", () => {
      const input = "Harry wakes.\n\n   \n\t\nKim waits.";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>Harry wakes.</p>\n<p>Kim waits.</p>");
    });

    it("trims leading and trailing whitespace from each line", () => {
      const input = "   Harry wakes.   ";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>Harry wakes.</p>");
    });

    it("splits on CRLF line endings from Windows clipboards", () => {
      const input = "Harry wakes.\r\n\r\nKim waits.";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>Harry wakes.</p>\n<p>Kim waits.</p>");
    });

    it("splits on bare CR line endings from old Mac files", () => {
      const input = "Harry wakes.\rKim waits.";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>Harry wakes.</p>\n<p>Kim waits.</p>");
    });

    it("escapes <, > and & so they display literally", () => {
      const input = "Kim < Harry & 3 > 2";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>Kim &lt; Harry &amp; 3 &gt; 2</p>");
    });

    it("returns an empty string for empty input", () => {
      const result = wrapPlainText("");

      expect(result).toBe("");
    });

    it("returns an empty string for whitespace-only input", () => {
      const result = wrapPlainText(" \n\r\n\t ");

      expect(result).toBe("");
    });
  });

  describe("prose with inline tags but no block tags", () => {
    it("wraps lines without escaping the inline markup", () => {
      const input = "<strong>LOGIC</strong> [Easy: Success] — Fine.\nHe <em>nods</em>.";

      const result = wrapPlainText(input);

      expect(result).toBe(
        "<p><strong>LOGIC</strong> [Easy: Success] — Fine.</p>\n<p>He <em>nods</em>.</p>"
      );
    });

    it("leaves a stray & unescaped once any tag is present", () => {
      const input = "<em>Kim</em> & Harry";

      const result = wrapPlainText(input);

      expect(result).toBe("<p><em>Kim</em> & Harry</p>");
    });

    it("treats <br> as inline, not as existing block structure", () => {
      const input = "Line one<br>Line two";

      const result = wrapPlainText(input);

      expect(result).toBe("<p>Line one<br>Line two</p>");
    });

    it("does not mistake a <p…>-prefixed custom tag for a paragraph", () => {
      const input = "<pretty>gloss</pretty>";

      const result = wrapPlainText(input);

      expect(result).toBe("<p><pretty>gloss</pretty></p>");
    });
  });

  describe("integration with transformDocument", () => {
    it("auto-colours a skill check pasted as plain text with a bold label", () => {
      const input = "<strong>VOLITION</strong> [Trivial: Success] — Just say it.";

      const result = transformDocument(input);

      expect(result).toBe(
        '<p class="de-convo"><span class="de-skill volition">VOLITION</span> ' +
          '<span class="de-check success">[Trivial: Success]</span> — Just say it.</p>'
      );
    });
  });
});

describe("Critical results", () => {
  it("colors a Critical Failure red", () => {
    const input = "<p><strong>DRAMA</strong> [Formidable: Critical Failure] — O, doomed prince!</p>";

    const result = transformDocument(input);

    expect(result).toBe(
      '<p class="de-convo"><span class="de-skill drama">DRAMA</span> ' +
        '<span class="de-check failure">[Formidable: Critical Failure]</span> — O, doomed prince!</p>'
    );
  });

  it("colors a Critical Success green", () => {
    const input = "<p><strong>ELECTROCHEMISTRY</strong> [Trivial: Critical Success] — Easy.</p>";

    const result = transformDocument(input);

    expect(result).toContain('<span class="de-check success">[Trivial: Critical Success]</span>');
  });

  it("colors a Critical Failure left plain after an already-colored skill", () => {
    const input =
      '<p class="de-convo"><span class="de-skill drama">DRAMA</span> [Formidable: Critical Failure] — O.</p>';

    const result = transformDocument(input);

    expect(result).toBe(
      '<p class="de-convo"><span class="de-skill drama">DRAMA</span> ' +
        '<span class="de-check failure">[Formidable: Critical Failure]</span> — O.</p>'
    );
    expect(diagnoseLine(result)).toBeNull();
  });

  it("leaves a bracket with no recognised result plain after a colored skill", () => {
    const input = '<p class="de-convo"><span class="de-skill drama">DRAMA</span> [Formidable: Botched] — O.</p>';

    const result = transformDocument(input);

    expect(result).toBe(input);
  });
});

describe("transformDocument on plain text with no bold", () => {
  it("colours a skill check whose name was typed without bold", () => {
    const input = "VOLITION [Easy: Success] — Just say it.";

    const result = transformDocument(input);

    expect(result).toBe(
      '<p class="de-convo"><span class="de-skill volition">VOLITION</span> ' +
        '<span class="de-check success">[Easy: Success]</span> — Just say it.</p>'
    );
  });

  it("colours a failed check and leaves the prose line between checks plain", () => {
    const input = "Kim looks at you.\nHALF-LIGHT [Formidable: Failure] — NO.";

    const result = transformDocument(input);

    expect(result).toBe(
      "<p>Kim looks at you.</p>\n" +
        '<p class="de-convo"><span class="de-skill half-light">HALF-LIGHT</span> ' +
        '<span class="de-check failure">[Formidable: Failure]</span> — NO.</p>'
    );
  });

  it("colours a sub-skill and keeps its parenthetical in the label", () => {
    const input = "PERCEPTION (HEARING) [Medium: Success] — A cough upstairs.";

    const result = transformDocument(input);

    expect(result).toContain('<span class="de-skill perception">PERCEPTION (HEARING)</span>');
  });

  it("colours a primal voice that has only a dash after its name", () => {
    const input = "LIMBIC SYSTEM — Put me back in the boat.";

    const result = transformDocument(input);

    expect(result).toBe(
      '<p class="de-convo"><span class="de-skill limbic-system">LIMBIC SYSTEM</span> — Put me back in the boat.</p>'
    );
  });

  it("colours a bench voice and its ruling", () => {
    const input = "THE PARTNER [Entered] — He is owed the reason anyway.";

    const result = transformDocument(input);

    expect(result).toBe(
      '<p class="de-bench"><span class="de-voice partner">THE PARTNER</span> ' +
        '<span class="de-ruling">[Entered]</span> — He is owed the reason anyway.</p>'
    );
  });

  it("turns **Markdown bold** around a skill name into a coloured check", () => {
    const input = "**ENCYCLOPEDIA** [Trivial: Success] — Fun fact.";

    const result = transformDocument(input);

    expect(result).toBe(
      '<p class="de-convo"><span class="de-skill encyclopedia">ENCYCLOPEDIA</span> ' +
        '<span class="de-check success">[Trivial: Success]</span> — Fun fact.</p>'
    );
  });

  it("turns **Markdown bold** in ordinary prose into <strong>", () => {
    const input = "It was **not** a good idea.";

    const result = transformDocument(input);

    expect(result).toBe("<p>It was <strong>not</strong> a good idea.</p>");
  });

  it("bolds a known skill typed bare inside existing HTML paragraphs", () => {
    const input = "<p>RHETORIC [Medium: Success] — Say it.</p>";

    const result = transformDocument(input);

    expect(result).toBe(
      '<p class="de-convo"><span class="de-skill rhetoric">RHETORIC</span> ' +
        '<span class="de-check success">[Medium: Success]</span> — Say it.</p>'
    );
  });

  it("bolds a known skill with no bracket so it gets flagged for one", () => {
    const input = "VOLITION — Just say it.";

    const result = transformDocument(input);

    expect(result).toBe("<p><strong>VOLITION</strong> — Just say it.</p>");
    expect(diagnoseLine(result)).toBe(
      "VOLITION needs a check bracket right after it, like [Easy: Success]."
    );
  });

  it("leaves a misspelt name unbolded and flags it with a suggestion", () => {
    const input = "VOLTION [Easy: Success] — Just say it.";

    const result = transformDocument(input);

    expect(result).toBe("<p>VOLTION [Easy: Success] — Just say it.</p>");
    expect(diagnoseLine(result)).toContain("Did you mean VOLITION?");
  });

  it("leaves a mixed-case name in prose alone", () => {
    const input = "Logic [Easy: Success] — prose that happens to start this way.";

    const result = transformDocument(input);

    expect(result).toBe("<p>Logic [Easy: Success] — prose that happens to start this way.</p>");
  });

  it("leaves an ALL-CAPS shout that isn't a skill name alone", () => {
    const input = "STOP — he yells.";

    const result = transformDocument(input);

    expect(result).toBe("<p>STOP — he yells.</p>");
  });

  it("does not bold a skill name that appears mid-sentence", () => {
    const input = "He used LOGIC [Easy: Success] — or tried to.";

    const result = transformDocument(input);

    expect(result).toBe("<p>He used LOGIC [Easy: Success] — or tried to.</p>");
  });
});

describe("findUnrecognizedLines", () => {
  describe("bold labels left uncoloured", () => {
    it.each([
      ["a misspelt skill before a bracket", "<p><strong>LOGIK</strong> [Easy: Success] — typo.</p>"],
      ["a <b> tag instead of <strong>", "<p><b>VOLITION</b> — wrong tag.</p>"],
      ["an en dash separator", "<p><strong>LOGIK</strong> – typo.</p>"],
      ["a hyphen-and-space separator", "<p><strong>LOGIK</strong> - typo.</p>"],
      ["no space before the bracket", "<p><strong>LOGIK</strong>[Easy: Success]</p>"],
      ["a hyphenated label", "<p><strong>HALF-LYTE</strong> — run.</p>"],
      ["leading indentation", "    <p><strong>LOGIK</strong> — typo.</p>"],
    ])("flags %s", (_label, line) => {
      const result = findUnrecognizedLines([line]);

      expect(result).toEqual([0]);
    });

    it("flags a label of exactly three letters", () => {
      const result = findUnrecognizedLines(["<p><strong>ABC</strong> — x</p>"]);

      expect(result).toEqual([0]);
    });

    it("ignores a label with only two letters", () => {
      const result = findUnrecognizedLines(["<p><strong>A-B</strong> — x</p>"]);

      expect(result).toEqual([]);
    });

    it("ignores a label that is not all capitals", () => {
      const result = findUnrecognizedLines(["<p><strong>Logic</strong> [Easy: Success] — x</p>"]);

      expect(result).toEqual([]);
    });

    it("ignores a bold label followed by prose rather than a bracket or dash", () => {
      const result = findUnrecognizedLines([
        "<p><strong>MOTION ON THE FLOOR:</strong> <em>Are we in love?</em></p>",
      ]);

      expect(result).toEqual([]);
    });

    it("ignores a hyphen glued to the next word", () => {
      const result = findUnrecognizedLines(["<p><strong>LOGIK</strong> -typo</p>"]);

      expect(result).toEqual([]);
    });

    it("ignores mismatched open and close tags", () => {
      const result = findUnrecognizedLines(["<p><strong>LOGIK</b> — typo.</p>"]);

      expect(result).toEqual([]);
    });

    it("ignores a bold label longer than 60 characters", () => {
      const label = "A".repeat(61);

      const result = findUnrecognizedLines([`<p><strong>${label}</strong> — x</p>`]);

      expect(result).toEqual([]);
    });

    it("ignores bold labels inside a paragraph that already has a class", () => {
      const result = findUnrecognizedLines(['<p class="note"><strong>LOGIK</strong> — x</p>']);

      expect(result).toEqual([]);
    });
  });

  describe("unbolded labels", () => {
    it("flags an ALL-CAPS label followed by a closed bracket", () => {
      const result = findUnrecognizedLines(["<p>RHETORIC [Medium: Success] — no bold.</p>"]);

      expect(result).toEqual([0]);
    });

    it("flags a label with a slash followed by a dash", () => {
      const result = findUnrecognizedLines(["<p>HAND/EYE COORDINATION — steady.</p>"]);

      expect(result).toEqual([0]);
    });

    it("ignores an unclosed bracket", () => {
      const result = findUnrecognizedLines(["<p>RHETORIC [Medium: Success — no close.</p>"]);

      expect(result).toEqual([]);
    });

    it("ignores a two-letter capitalised word before a bracket", () => {
      const result = findUnrecognizedLines(["<p>OK [fine] then.</p>"]);

      expect(result).toEqual([]);
    });

    it("ignores ordinary sentences that start with a capital", () => {
      const result = findUnrecognizedLines(["<p>The session is called to order.</p>"]);

      expect(result).toEqual([]);
    });
  });

  describe("coloured skills with an uncoloured bracket", () => {
    it("flags a bracket whose outcome was not recognised", () => {
      const result = findUnrecognizedLines([
        '<p class="de-convo"><span class="de-skill drama">DRAMA</span> [Formidable: Botched] — O.</p>',
      ]);

      expect(result).toEqual([0]);
    });

    it("ignores the deliberate [—] no-roll bracket", () => {
      const result = findUnrecognizedLines([
        '<p class="de-convo"><span class="de-skill shivers">SHIVERS</span> [—] — rain.</p>',
      ]);

      expect(result).toEqual([]);
    });

    it("ignores a fully coloured check", () => {
      const result = findUnrecognizedLines([
        '<p class="de-convo"><span class="de-skill logic">LOGIC</span> ' +
          '<span class="de-check success">[Easy: Success]</span> — ok</p>',
      ]);

      expect(result).toEqual([]);
    });

    it("ignores a bracketless primal voice line", () => {
      const result = findUnrecognizedLines([
        '<p class="de-convo"><span class="de-skill limbic-system">LIMBIC SYSTEM</span> — boat.</p>',
      ]);

      expect(result).toEqual([]);
    });
  });

  describe("result shape", () => {
    it("returns the zero-based indexes of only the flagged lines, in order", () => {
      const lines = [
        "<p>Prose.</p>",
        "<p><strong>LOGIK</strong> — typo.</p>",
        "<hr>",
        "<p>RHETORIC [Easy: Failure] — no bold.</p>",
        "<p>More prose.</p>",
      ];

      const result = findUnrecognizedLines(lines);

      expect(result).toEqual([1, 3]);
    });

    it("returns an empty list for an empty document", () => {
      const result = findUnrecognizedLines([]);

      expect(result).toEqual([]);
    });

    it("finds nothing to check in a freshly transformed, correctly written chapter", () => {
      const lines = transformDocument(
        "<p><strong>VOLITION</strong> [Trivial: Success] — Just say it.</p>\n<p>He says nothing.</p>"
      ).split("\n");

      const result = findUnrecognizedLines(lines);

      expect(result).toEqual([]);
    });
  });
});

describe("diagnoseLine", () => {
  describe("unknown names", () => {
    it("suggests the skill a one-letter typo was meant to be", () => {
      const result = diagnoseLine("<p><strong>LOGIK</strong> [Easy: Success] — typo.</p>");

      expect(result).toBe('"LOGIK" isn\'t a skill name the formatter knows. Did you mean LOGIC?');
    });

    it("suggests the skill when a trailing colon is the only difference", () => {
      const result = diagnoseLine("<p><strong>VOLITION:</strong> — hold.</p>");

      expect(result).toBe('"VOLITION:" isn\'t a skill name the formatter knows. Did you mean VOLITION?');
    });

    it("suggests a multi-word skill with a missing letter", () => {
      const result = diagnoseLine("<p><strong>INLAND EMPIR</strong> [Easy: Success] — hum.</p>");

      expect(result).toBe('"INLAND EMPIR" isn\'t a skill name the formatter knows. Did you mean INLAND EMPIRE?');
    });

    it("suggests a bench voice for a misspelt voice name", () => {
      const result = diagnoseLine("<p><strong>THE PARTNR</strong> [Entered] — x</p>");

      expect(result).toBe('"THE PARTNR" isn\'t a skill name the formatter knows. Did you mean THE PARTNER?');
    });

    it("makes no suggestion when nothing is close", () => {
      const result = diagnoseLine("<p><strong>NARRATOR</strong> — Meanwhile.</p>");

      expect(result).toBe('"NARRATOR" isn\'t a skill name the formatter knows.');
    });

    it("makes no suggestion when a short label is two edits away", () => {
      const result = diagnoseLine("<p><strong>LOGAK</strong> — x</p>");

      expect(result).toBe('"LOGAK" isn\'t a skill name the formatter knows.');
    });
  });

  describe("known names in the wrong shape", () => {
    it("asks for <strong> instead of <b> around a real skill", () => {
      const result = diagnoseLine("<p><b>VOLITION</b> [Easy: Success] — hold.</p>");

      expect(result).toBe("Use <strong> instead of <b> around VOLITION.");
    });

    it("asks for bold around an unbolded real skill", () => {
      const result = diagnoseLine("<p>RHETORIC [Medium: Success] — win.</p>");

      expect(result).toBe("RHETORIC needs to be bold: wrap it in <strong>.");
    });

    it("asks for a check bracket when a skill is followed by a dash", () => {
      const result = diagnoseLine("<p><strong>LOGIC</strong> — control.</p>");

      expect(result).toBe("LOGIC needs a check bracket right after it, like [Easy: Success].");
    });

    it("asks for a ruling bracket when a bench voice is followed by a dash", () => {
      const result = diagnoseLine("<p><strong>THE BOY</strong> — Stand straight.</p>");

      expect(result).toBe("THE BOY needs a ruling bracket right after it, like [Sustained].");
    });

    it("accepts a known alias as a real skill name", () => {
      const result = diagnoseLine("<p><b>HALF LIGHT</b> — run.</p>");

      expect(result).toBe("Use <strong> instead of <b> around HALF LIGHT.");
    });
  });

  describe("edited labels on already-colored lines", () => {
    it("suggests the skill when a colored label is misspelt", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill volition">VOLTION</span> ' +
          '<span class="de-check success">[Medium: Success]</span> — Order.</p>'
      );

      expect(result).toBe('"VOLTION" isn\'t a skill name the formatter knows. Did you mean VOLITION?');
    });

    it("explains when the label names a different skill than the color", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill volition">LOGIC</span> — x</p>'
      );

      expect(result).toBe("The label says LOGIC but it's colored as VOLITION. Pick the skill below to fix it.");
    });

    it("accepts a sub-skill label that maps to the same color", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill perception">PERCEPTION (HEARING)</span> — x</p>'
      );

      expect(result).toBeNull();
    });

    it("accepts an alias label that maps to the same color", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill limbic-system">THE LIMBIC SYSTEM</span> — boat.</p>'
      );

      expect(result).toBeNull();
    });

    it("ignores an empty colored label", () => {
      const result = diagnoseLine('<p class="de-convo"><span class="de-skill logic"></span> — x</p>');

      expect(result).toBeNull();
    });
  });

  describe("check color that disagrees with the bracket", () => {
    it("flags a green check whose bracket says Failure", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Medium: Failure]</span> — x</p>'
      );

      expect(result).toBe("[Medium: Failure] is colored green like a Success. Pick Failure below to color it red.");
    });

    it("flags a red check whose bracket says Critical Success", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check failure">[Godly: Critical Success]</span> — x</p>'
      );

      expect(result).toBe(
        "[Godly: Critical Success] is colored red like a Failure. Pick Success below to color it green."
      );
    });

    it("accepts a red Critical Failure", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill drama">DRAMA</span> <span class="de-check failure">[Formidable: Critical Failure]</span> — O.</p>'
      );

      expect(result).toBeNull();
    });

    it("leaves free-form bracket wording alone whatever its color", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill drama">DRAMA</span> <span class="de-check success">[Formidable: Botched, gloriously]</span> — O.</p>'
      );

      expect(result).toBeNull();
    });

    it("does not rewrite the line when coloring the document", () => {
      const input =
        '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Medium: Failure]</span> — x</p>';

      const result = transformDocument(input);

      expect(result).toBe(input);
    });
  });

  describe("uncolored outcome brackets", () => {

    it("quotes a bracket missing the colon and shows the expected shape", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill logic">LOGIC</span> [Easy Success] — x</p>'
      );

      expect(result).toBe("[Easy Success] has no result to color. Write it like [Easy: Success] or [Easy: Failure].");
    });

    it("quotes a bracket with an unknown result word", () => {
      const result = diagnoseLine(
        '<p class="de-convo"><span class="de-skill logic">LOGIC</span> [Medium: Pass] — x</p>'
      );

      expect(result).toBe("[Medium: Pass] has no result to color. Write it like [Easy: Success] or [Easy: Failure].");
    });
  });

  describe("lines with nothing wrong", () => {
    it("returns null for prose", () => {
      const result = diagnoseLine("<p>Harry wakes.</p>");

      expect(result).toBeNull();
    });

    it("returns null for a colored check", () => {
      const result = diagnoseLine(transformDocument("<p><strong>LOGIC</strong> [Easy: Success] — ok</p>"));

      expect(result).toBeNull();
    });

    it("returns null for a bracketless primal voice", () => {
      const result = diagnoseLine(transformDocument("<p><strong>LIMBIC SYSTEM</strong> — boat.</p>"));

      expect(result).toBeNull();
    });
  });
});

describe("misspeltLabel", () => {
  it.each([
    ["an edited colored label", '<p class="de-convo"><span class="de-skill volition">VOLTION</span> — x</p>', "VOLTION"],
    ["a bold label", "<p><strong>LOGIK</strong> [Easy: Success] — x</p>", "LOGIK"],
    ["a <b> label", "<p><b>EMPATHE</b> — x</p>", "EMPATHE"],
    ["a bare label", "<p>RHETORC [Easy: Success] — x</p>", "RHETORC"],
  ])("returns the unknown name from %s", (_label, line, expected) => {
    expect(misspeltLabel(line)).toBe(expected);
  });

  it.each([
    ["a correctly spelt colored label", '<p class="de-convo"><span class="de-skill logic">LOGIC</span> — x</p>'],
    ["a known skill in the wrong tag", "<p><b>VOLITION</b> — x</p>"],
    ["a known bench voice", "<p><strong>THE BOY</strong> — x</p>"],
    ["a colored label that names a different skill", '<p class="de-convo"><span class="de-skill volition">LOGIC</span> — x</p>'],
    ["prose", "<p>Harry wakes.</p>"],
  ])("returns null for %s", (_label, line) => {
    expect(misspeltLabel(line)).toBeNull();
  });
});

describe("markTypo", () => {
  it("wraps the label text after its tag, not the matching class name", () => {
    const highlighted = highlightLine('<p class="de-convo"><span class="de-skill volition">VOLTION</span> — x</p>');

    const result = markTypo(highlighted, "VOLTION");

    expect(result).toContain('<span class="tok-typo">VOLTION</span>');
    expect(result.match(/tok-typo/g)).toHaveLength(1);
  });

  it("returns the line unchanged when the label isn't there", () => {
    const highlighted = highlightLine("<p>Harry wakes.</p>");

    expect(markTypo(highlighted, "LOGIK")).toBe(highlighted);
  });

  it("escapes the label the same way the highlighter does", () => {
    const highlighted = highlightLine("<p><strong>R&D</strong> — x</p>");

    expect(markTypo(highlighted, "R&D")).toContain('<span class="tok-typo">R&amp;D</span>');
  });
});

describe("recolorDocument", () => {
  it.each([
    ["Windows", "\r\n"],
    ["old Mac", "\r"],
  ])("colors every line of a file with %s line endings", (_label, ending) => {
    const lines = ["<p>Before.</p>", "<p><strong>LOGIC</strong> [Easy: Success] — Hm.</p>", "<p>After.</p>"];

    const result = recolorDocument(lines.join(ending));

    expect(result).toBe(recolorDocument(lines.join("\n")));
    expect(result).toContain('<span class="de-skill logic">LOGIC</span>');
  });

  it("colors a line written as a check", () => {
    const input = "<p>LOGIC [Easy: Success] — Hm.</p>";

    const result = recolorDocument(input);

    expect(result).toContain('<span class="de-skill logic">LOGIC</span>');
  });

  it("leaves a line the writer un-formatted as plain text", () => {
    const cleared = "<p>LOGIC [Easy: Success] — Hm.</p>";
    const input = `<p>Before.</p>\n${cleared}\n<p><strong>VOLITION</strong> [Easy: Success] — Go.</p>`;

    const result = recolorDocument(input, new Set([cleared]));

    expect(result.split("\n")).toEqual([
      "<p>Before.</p>",
      cleared,
      '<p class="de-convo"><span class="de-skill volition">VOLITION</span> <span class="de-check success">[Easy: Success]</span> — Go.</p>',
    ]);
  });

  it("matches kept lines regardless of surrounding whitespace", () => {
    const cleared = "<p>LOGIC [Easy: Success] — Hm.</p>";

    const result = recolorDocument(`  ${cleared}`, new Set([cleared]));

    expect(result).toBe(`  ${cleared}`);
  });
});

describe("Remove formatting, then clicking out of the HTML box", () => {
  const colored =
    '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Easy: Success]</span> — Hm.</p>';

  it("keeps the un-formatted line plain when it is remembered", () => {
    const cleared = clearFormatting(colored);
    const remembered = new Set([cleared.trim()]);

    const result = recolorDocument(`<p>Intro.</p>\n${cleared}`, remembered);

    expect(result).toBe(`<p>Intro.</p>\n${cleared}`);
    expect(diagnoseLine(cleared)).not.toBeNull();
  });

  it("re-colors the un-formatted line if nothing remembers it (the old bug)", () => {
    const cleared = clearFormatting(colored);

    const result = recolorDocument(cleared);

    expect(result).toContain('<span class="de-skill logic">LOGIC</span>');
  });

  it("colors the line again once its text has been edited", () => {
    const cleared = clearFormatting(colored);
    const remembered = new Set([cleared.trim()]);
    const edited = cleared.replace("Hm.", "Hm, actually.");

    const result = recolorDocument(edited, remembered);

    expect(result).toContain('<span class="de-skill logic">LOGIC</span>');
  });
});
