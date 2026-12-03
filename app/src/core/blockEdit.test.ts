import {
  ensureEmDash,
  DIFFICULTIES,
  applyDifficulty,
  applyOutcome,
  applySkill,
  applyVoice,
  clearFormatting,
  parseBlock,
} from "./blockEdit";

const FORMATTED =
  '<p class="de-convo"><span class="de-skill logic">LOGIC </span> <span class="de-check success">[Easy: success]</span> — <em>It is a nervous tic.</em></p>';
const BENCH =
  '<p class="de-bench"><span class="de-voice lieutenant">THE LIEUTENANT</span> <span class="de-ruling">[Overruled]</span> — <em>We do not open files we cannot close.</em></p>';

describe("parseBlock", () => {
  it("reads skill, outcome and bracket from a formatted line", () => {
    expect(parseBlock(FORMATTED)).toEqual({
      skillCls: "logic",
      outcome: "success",
      hasBracket: true,
      difficulty: "Easy",
      voiceCls: null,
      isBench: false,
    });
  });

  it("returns nulls for a plain paragraph", () => {
    expect(parseBlock("<p>He says nothing.</p>")).toEqual({
      skillCls: null,
      outcome: null,
      hasBracket: false,
      difficulty: null,
      voiceCls: null,
      isBench: false,
    });
  });

  it("reads the voice and flags a bench line", () => {
    expect(parseBlock(BENCH)).toEqual({
      skillCls: null,
      outcome: null,
      hasBracket: true,
      difficulty: null,
      voiceCls: "lieutenant",
      isBench: true,
    });
  });
});

describe("applySkill", () => {
  it("replaces both the class and the label text of an existing skill span", () => {
    const out = applySkill(FORMATTED, "INLAND EMPIRE");
    expect(out).toContain('<span class="de-skill inland-empire">INLAND EMPIRE </span>');
    expect(out).not.toContain("LOGIC");
  });

  it("converts a <strong> label into a skill span", () => {
    const out = applySkill(
      "<p><strong>LOGIC</strong> [Easy: success] — body</p>",
      "VOLITION"
    );
    expect(out).toBe(
      '<p class="de-convo"><span class="de-skill volition">VOLITION</span> <span class="de-check success">[Easy: success]</span> — body</p>'
    );
  });

  it("wraps a plain uppercase leading label", () => {
    const out = applySkill("<p>HALF-LIGHT [Heroic: failure] — text</p>", "HALF-LIGHT");
    expect(out).toBe(
      '<p class="de-convo"><span class="de-skill half-light">HALF-LIGHT</span> <span class="de-check failure">[Heroic: failure]</span> — text</p>'
    );
  });

  it("prepends a skill span and an em dash when no label is found", () => {
    const out = applySkill("<p>Your hand clenches.</p>", "SHIVERS");
    expect(out).toBe(
      '<p class="de-convo"><span class="de-skill shivers">SHIVERS</span> — Your hand clenches.</p>'
    );
  });

  it("keeps existing classes when adding de-convo", () => {
    const out = applySkill('<p class="fancy">LOGIC — hm</p>', "LOGIC");
    expect(out).toContain('<p class="de-convo fancy">');
  });
});

describe("applyOutcome", () => {
  it("rewrites class and bracket text, preserving the tier", () => {
    const out = applyOutcome(FORMATTED, "failure");
    expect(out).toContain('<span class="de-check failure">[Easy: Failure]</span>');
    expect(out).not.toContain("success");
  });

  it("wraps a plain bracket", () => {
    const out = applyOutcome("<p>LOGIC [Challenging: failure] — text</p>", "success");
    expect(out).toContain(
      '<span class="de-check success">[Challenging: Success]</span>'
    );
  });

  it("gives a tierless bracket the default Medium difficulty", () => {
    const out = applyOutcome("<p>LOGIC [—] — text</p>", "success");
    expect(out).toContain('<span class="de-check success">[Medium: Success]</span>');
  });

  it("adds a Medium bracket after the skill when the line has none", () => {
    const line = '<p class="de-convo"><span class="de-skill logic">LOGIC</span> — text</p>';

    const out = applyOutcome(line, "failure");

    expect(out).toBe(
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> ' +
        '<span class="de-check failure">[Medium: Failure]</span> — text</p>'
    );
  });

  it("keeps an existing difficulty when switching result", () => {
    const line =
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> [Formidable: Success] — O.</p>';

    const out = applyOutcome(line, "failure");

    expect(out).toContain('<span class="de-check failure">[Formidable: Failure]</span>');
  });

  it("keeps Critical when re-picking the same result", () => {
    const line =
      '<p class="de-convo"><span class="de-skill drama">DRAMA</span> <span class="de-check failure">[Formidable: Critical Failure]</span> — O.</p>';

    const out = applyOutcome(line, "failure");

    expect(out).toContain('<span class="de-check failure">[Formidable: Critical Failure]</span>');
  });

  it("keeps Critical when flipping the result", () => {
    const line =
      '<p class="de-convo"><span class="de-skill drama">DRAMA</span> <span class="de-check failure">[Formidable: Critical Failure]</span> — O.</p>';

    const out = applyOutcome(line, "success");

    expect(out).toContain('<span class="de-check success">[Formidable: Critical Success]</span>');
  });

  it("does not add Critical to a plain result", () => {
    const line =
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Easy: Success]</span> — x</p>';

    const out = applyOutcome(line, "failure");

    expect(out).toContain('<span class="de-check failure">[Easy: Failure]</span>');
  });

  it("leaves lines without brackets unchanged", () => {
    const line = "<p>He says nothing.</p>";
    expect(applyOutcome(line, "success")).toBe(line);
  });
});

describe("applyVoice", () => {
  it("replaces both the class and the label text of an existing voice span", () => {
    const out = applyVoice(BENCH, "THE BOY");
    expect(out).toContain('<span class="de-voice boy">THE BOY</span>');
    expect(out).toContain('class="de-bench"');
    expect(out).not.toContain("THE LIEUTENANT");
    expect(out).toContain("[Overruled]");
  });

  it("converts a <strong> bench label into a voice span", () => {
    const out = applyVoice("<p><strong>THE PARTNER</strong> [Entered] — body</p>", "THE PARTNER");
    expect(out).toBe(
      '<p class="de-bench"><span class="de-voice partner">THE PARTNER</span> <span class="de-ruling">[Entered]</span> — body</p>'
    );
  });

  it("converts a skill line into a bench line, keeping the bracket as a ruling", () => {
    const out = applyVoice(FORMATTED, "THE PARTNER");
    expect(out).toContain('class="de-bench"');
    expect(out).toContain('<span class="de-voice partner">THE PARTNER </span>');
    expect(out).toContain('<span class="de-ruling">[Easy: success]</span>');
    expect(out).not.toContain("de-check");
    expect(out).not.toContain("de-convo");
  });
});

describe("clearFormatting — bench", () => {
  it("unwraps voice and ruling spans and drops de-bench", () => {
    expect(clearFormatting(BENCH)).toBe(
      "<p>THE LIEUTENANT [Overruled] — <em>We do not open files we cannot close.</em></p>"
    );
  });

  it("round-trips with applyVoice on a plain line", () => {
    const plain = "<p>THE PARTNER [Entered] — body</p>";
    expect(clearFormatting(applyVoice(plain, "THE PARTNER"))).toBe(plain);
  });
});

describe("clearFormatting", () => {

  it("unwraps spans and drops de-convo", () => {
    expect(clearFormatting(FORMATTED)).toBe(
      "<p>LOGIC  [Easy: success] — <em>It is a nervous tic.</em></p>"
    );
  });

  it("round-trips with applySkill on a plain line", () => {
    const plain = "<p>HALF-LIGHT [Heroic: failure] — text</p>";
    expect(clearFormatting(applySkill(plain, "HALF-LIGHT"))).toBe(plain);
  });
});

describe("DIFFICULTIES", () => {
  it("lists the game's nine tiers, easiest first", () => {
    expect(DIFFICULTIES.map((d) => d.name)).toEqual([
      "Trivial", "Easy", "Medium", "Challenging", "Formidable",
      "Legendary", "Heroic", "Godly", "Impossible",
    ]);
  });
});

describe("applyDifficulty", () => {
  it("swaps the tier of a colored check and keeps its result", () => {
    const out = applyDifficulty(FORMATTED, "Heroic");

    expect(out).toContain('<span class="de-check success">[Heroic: success]</span>');
  });

  it("keeps a Critical result when changing the tier", () => {
    const out = applyDifficulty(
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Easy: Critical Success]</span> — x</p>',
      "Godly"
    );

    expect(out).toContain("[Godly: Critical Success]");
  });

  it("adds a tier to a bracket that only has a result", () => {
    const out = applyDifficulty('<p class="de-convo"><span class="de-skill logic">LOGIC</span> [Success] — x</p>', "Trivial");

    expect(out).toContain("[Trivial: Success]");
  });

  it("leaves the no-roll [—] bracket alone", () => {
    const line = '<p class="de-convo"><span class="de-skill shivers">SHIVERS</span> [—] — rain.</p>';

    expect(applyDifficulty(line, "Easy")).toBe(line);
  });

  it("leaves a line with no bracket alone", () => {
    const line = '<p class="de-convo"><span class="de-skill logic">LOGIC</span> — x</p>';

    expect(applyDifficulty(line, "Easy")).toBe(line);
  });
});

describe("parseBlock — difficulty", () => {
  it("reads a known difficulty from the bracket, ignoring case", () => {
    expect(parseBlock(FORMATTED).difficulty).toBe("Easy");
  });

  it("returns null for a tier that isn't one of the game's", () => {
    expect(parseBlock("<p>LOGIC [Spicy: Success] — x</p>").difficulty).toBeNull();
  });

  it("returns null for a bracket with no tier", () => {
    expect(parseBlock("<p>LOGIC [—] — x</p>").difficulty).toBeNull();
  });
});

describe("em dash after menu edits", () => {
  it("adds the dash after the bracket when Success is picked on a bracketless line", () => {
    const line = '<p class="de-convo"><span class="de-skill logic">LOGIC</span> Something is off.</p>';

    const out = applyOutcome(line, "success");

    expect(out).toBe(
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> ' +
        '<span class="de-check success">[Medium: Success]</span> — Something is off.</p>'
    );
  });

  it("turns a hyphen after the bracket into an em dash", () => {
    const line =
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Easy: Success]</span> - Hm.</p>';

    const out = applyDifficulty(line, "Formidable");

    expect(out).toBe(
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Formidable: Success]</span> — Hm.</p>'
    );
  });

  it("turns an en dash into an em dash", () => {
    const line = "<p><strong>LOGIC</strong> [Easy: Success] – Hm.</p>";

    const out = applySkill(line, "VOLITION");

    expect(out).toContain("</span> — Hm.</p>");
  });

  it("keeps a mood tag before the dash", () => {
    const line =
      '<p class="de-convo"><span class="de-skill limbic-system">LIMBIC SYSTEM</span> (already crying) I was dreaming.</p>';

    const out = applySkill(line, "ANCIENT REPTILIAN BRAIN");

    expect(out).toBe(
      '<p class="de-convo"><span class="de-skill ancient-reptilian-brain">ANCIENT REPTILIAN BRAIN</span> (already crying) — I was dreaming.</p>'
    );
  });

  it("leaves a line that already has the dash as it was", () => {
    const line =
      '<p class="de-convo"><span class="de-skill limbic-system">LIMBIC SYSTEM</span> (already crying) — I was dreaming.</p>';

    const out = ensureEmDash(line);

    expect(out).toBe(line);
  });

  it("leaves a stub with no text after the bracket alone", () => {
    const line = '<p class="de-convo"><span class="de-skill logic">LOGIC</span> [—]</p>';

    const out = ensureEmDash(line);

    expect(out).toBe(line);
  });

  it("adds the dash after a bench ruling", () => {
    const line = '<p><strong>THE BOY</strong> [Standing order] Hold the line.</p>';

    const out = applyVoice(line, "THE PARTNER");

    expect(out).toContain('<span class="de-ruling">[Standing order]</span> — Hold the line.</p>');
  });

  it("does not add a dash when the edit changed nothing", () => {
    const line = "<p>Plain prose, no label.</p>";

    const out = applyOutcome(line, "success");

    expect(out).toBe(line);
  });

  it("leaves Remove formatting without a dash change", () => {
    const line =
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Easy: Success]</span> — Hm.</p>';

    const out = clearFormatting(line);

    expect(out).toBe("<p>LOGIC [Easy: Success] — Hm.</p>");
  });
});

describe("applyVoice on lines that aren't colored yet", () => {
  it("colors the voice and wraps its ruling bracket", () => {
    const line = "<p><strong>THE BOY</strong> [Standing order] — Hold the line.</p>";

    const out = applyVoice(line, "THE BOY");

    expect(out).toBe(
      '<p class="de-bench"><span class="de-voice boy">THE BOY</span> ' +
        '<span class="de-ruling">[Standing order]</span> — Hold the line.</p>'
    );
  });

  it("wraps the ruling after a bare, unbolded voice name", () => {
    const line = "<p>THE LIEUTENANT [Overruled] — No.</p>";

    const out = applyVoice(line, "THE LIEUTENANT");

    expect(out).toBe(
      '<p class="de-bench"><span class="de-voice lieutenant">THE LIEUTENANT</span> ' +
        '<span class="de-ruling">[Overruled]</span> — No.</p>'
    );
  });

  it("keeps the ruling's free-form text exactly", () => {
    const line = "<p><strong>THE PARTNER</strong> [Struck, with prejudice] — Again.</p>";

    const out = applyVoice(line, "THE PARTNER");

    expect(out).toContain('<span class="de-ruling">[Struck, with prejudice]</span>');
  });

  it("adds no ruling when the line has no bracket", () => {
    const line = "<p>He is owed the reason anyway.</p>";

    const out = applyVoice(line, "THE PARTNER");

    expect(out).toBe(
      '<p class="de-bench"><span class="de-voice partner">THE PARTNER</span> — He is owed the reason anyway.</p>'
    );
  });
});
