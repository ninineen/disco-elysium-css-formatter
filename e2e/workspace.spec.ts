import { expect, test } from "@playwright/test";
import {
  FULL_PAGE_CHAPTER,
  loadSample,
  loadText,
  preview,
  SHORT_CHAPTER,
  SHORT_LINE,
  skipTips,
  source,
  WRAPPED_CHAPTER,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipTips(page);
});

test("the sample loads with colored checks in the preview", async ({ page }) => {
  await loadSample(page);

  const success = preview(page).locator(".de-check.success").first();
  const failure = preview(page).locator(".de-check.failure").first();
  await expect(preview(page).locator(".de-skill.logic").first()).toHaveText("LOGIC");
  await expect(success).toBeVisible();
  await expect(failure).toBeVisible();

  const color = (el: Element) => getComputedStyle(el).color;
  const colors = {
    text: await preview(page).evaluate(color),
    skill: await preview(page).locator(".de-skill.logic").first().evaluate(color),
    success: await success.evaluate(color),
    failure: await failure.evaluate(color),
  };
  expect(new Set(Object.values(colors)).size, `Colors should all differ: ${JSON.stringify(colors)}`).toBe(4);
});

test("the line menu changes the result and the skill, and Undo reverts both", async ({ page }) => {
  await loadText(page, SHORT_CHAPTER);
  const menu = page.getByRole("menu", { name: "Line formatting" });
  const line = preview(page).locator("p").nth(1);
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  const original = await source(page).inputValue();
  expect(original).toContain('<span class="de-check success">[Easy: Success]</span>');

  await line.click();
  await expect(menu).toBeVisible();
  await menu.getByRole("button", { name: "Failure", exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(source(page)).toHaveValue(/<span class="de-check failure">\[Easy: Failure\]<\/span>/);
  const withFailure = await source(page).inputValue();

  await line.click();
  await menu.getByRole("button", { name: "EMPATHY", exact: true }).click();
  await expect(source(page)).toHaveValue(/<span class="de-skill empathy">EMPATHY<\/span>/);

  await undo.click();
  await expect(source(page)).toHaveValue(withFailure);
  await undo.click();
  await expect(source(page)).toHaveValue(original);
  await expect(undo).toBeDisabled();
});

for (const [kind, chapter] of [
  ["saved as a full page", FULL_PAGE_CHAPTER],
  ["inside a wrapper", WRAPPED_CHAPTER],
] as const) {
  test(`the line menu edits the clicked line in the HTML box, with a chapter ${kind}`, async ({ page }) => {
    await loadText(page, SHORT_LINE);
    await source(page).fill(chapter);
    await source(page).blur();
    await expect(source(page)).toHaveValue(/<span class="de-skill logic">LOGIC<\/span>/);
    const original = await source(page).inputValue();

    await preview(page).locator("p", { hasText: "LOGIC" }).click();
    await page
      .getByRole("menu", { name: "Line formatting" })
      .getByRole("button", { name: "EMPATHY", exact: true })
      .click();

    await expect(source(page)).toHaveValue(
      original.replace('<span class="de-skill logic">LOGIC</span>', '<span class="de-skill empathy">EMPATHY</span>')
    );
  });
}

test("a file from another editor loads as plain paragraphs with colored checks", async ({ page }) => {
  await loadText(
    page,
    FULL_PAGE_CHAPTER.replace(
      "<p><strong>LOGIC</strong> [Easy: Success] — It was plugged in.</p>",
      '<p dir="auto"><span style="font-weight: 700">LOGIC</span> <span class="x" style="color: green">[Easy: Success]</span> — <i>It was <b>plugged</b> in.</i></p>'
    )
  );

  await expect(source(page)).toHaveValue(
    [
      "<h1>One-shots</h1>",
      '<p class="de-convo"><span class="de-skill logic">LOGIC</span> <span class="de-check success">[Easy: Success]</span> — <em>It was <strong>plugged</strong> in.</em></p>',
    ].join("\n")
  );
});

for (const [kind, chapter] of [
  ["a full page", FULL_PAGE_CHAPTER],
  ["a page without its head", FULL_PAGE_CHAPTER.slice(FULL_PAGE_CHAPTER.indexOf("<h1>")).replace("<p>", '<p dir="auto">')],
] as const) {
  test(`${kind} pasted into the HTML box is cleaned and colored`, async ({ page }) => {
    await loadText(page, SHORT_LINE);
    await page.evaluate((text) => navigator.clipboard.writeText(text), chapter);
    await source(page).selectText();
    await page.keyboard.press("ControlOrMeta+V");

    await expect(source(page)).toHaveValue(/^<h1>One-shots<\/h1>\n<p class="de-convo">.*<\/p>$/);
    await expect(preview(page).locator(".de-skill.logic")).toHaveText("LOGIC");
  });
}

test("work saved as a full page opens cleaned and colored", async ({ page }) => {
  await page.addInitScript((html) => window.localStorage.setItem("de-formatter:htmlSource", html), FULL_PAGE_CHAPTER);
  await page.goto("/");

  await expect(source(page)).toHaveValue(/^<h1>One-shots<\/h1>\n<p class="de-convo">.*<\/p>$/);
  await expect(preview(page).locator(".de-skill.logic")).toHaveText("LOGIC");
});

test("the preview scrolls with the wheel, the HTML follows, and a click picks the right line", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await loadSample(page);
  const line = preview(page).locator("p", { hasText: "DRAMA" }).first();
  const sourceLine = page.locator(".editor-line", { hasText: ">DRAMA<" }).first();
  await expect(line).not.toBeInViewport();

  await page.locator(".preview-pane-outer").hover();
  await page.mouse.wheel(0, 1000);
  await expect(line).toBeInViewport({ ratio: 1 });
  await expect(sourceLine).toBeInViewport();

  await line.click();
  const menu = page.getByRole("menu", { name: "Line formatting" });
  await expect(menu.locator(".skill-dropdown-item.is-current")).toContainText("DRAMA");
  await expect(sourceLine).toHaveClass(/is-active/);
});

for (const [kind, typed] of [
  ["plain text", "<p>Somebody claps.</p>"],
  ["a new check", "<p>EMPATHY [Easy: Failure] — They mean it.</p>"],
] as const) {
  test(`the first click on a line opens its menu after typing ${kind}`, async ({ page }) => {
    await loadText(page, SHORT_CHAPTER);
    await source(page).fill(`${SHORT_CHAPTER}\n${typed}`);

    // One press, held long enough for the HTML box to react to losing focus.
    await preview(page).locator("p", { hasText: "LOGIC" }).click({ delay: 600 });

    const menu = page.getByRole("menu", { name: "Line formatting" });
    await expect(menu.locator(".skill-dropdown-item.is-current")).toContainText("LOGIC");
    if (kind === "a new check") await expect(preview(page).locator(".de-skill.empathy")).toHaveText("EMPATHY");
  });
}

for (const [screen, viewport, text] of [
  ["desktop", { width: 1280, height: 800 }, "MOTION ON THE FLOOR"],
  ["phone", { width: 390, height: 844 }, "LIMBIC SYSTEM"],
] as const) {
  test(`a clicked line stays where it is on a ${screen} screen`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await loadSample(page);
    // Flagging lines redraws the preview once, just after loading.
    await expect(preview(page).locator(".needs-check")).toHaveCount(1);
    const line = preview(page).locator("p", { hasText: text }).first();
    await line.scrollIntoViewIfNeeded();
    const before = await line.boundingBox();

    await line.click();
    // The HTML box scrolls to the same line, which mustn't move the preview.
    await expect.poll(() => page.locator(".editor-scroll").evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

    const after = await line.boundingBox();
    expect(Math.abs(after!.y - before!.y), "How far the clicked line moved, in px").toBeLessThanOrEqual(1);
  });
}

test("Copy puts the HTML source on the clipboard", async ({ page }) => {
  await loadText(page, SHORT_CHAPTER);

  await page.getByRole("button", { name: "Copy AO3 HTML" }).click();
  await expect(page.getByRole("button", { name: "Copied!" })).toBeVisible();

  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await source(page).inputValue());
  expect(copied).toContain('class="de-skill logic"');
});

test("work comes back after Start over and Restore", async ({ page }) => {
  await loadText(page, SHORT_CHAPTER);
  const work = await source(page).inputValue();

  await page.getByRole("button", { name: "Start over" }).click();
  await expect(source(page)).toBeHidden();
  await page.getByRole("button", { name: "Restore previous work" }).click();

  await expect(source(page)).toHaveValue(work);
});

test("work survives a reload", async ({ page }) => {
  await loadText(page, SHORT_CHAPTER);
  const work = await source(page).inputValue();

  await page.reload();

  await expect(source(page)).toHaveValue(work);
  await expect(preview(page).locator(".de-skill.logic")).toHaveText("LOGIC");
});
