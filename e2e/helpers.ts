import { expect, type Locator, type Page } from "@playwright/test";

const TIPS_SEEN_KEY = "de-formatter:hintsSeen";

export const SHORT_LINE = "<p>Hi.</p>";

export const SHORT_CHAPTER = [
  "<p>The kettle clicks off.</p>",
  "<p><strong>LOGIC</strong> [Easy: Success] — It was plugged in.</p>",
  "<p>Nobody claps.</p>",
].join("\n");

/** A chapter exported as a full page, with styles meant for that page alone. */
export const FULL_PAGE_CHAPTER = [
  "<!DOCTYPE html>",
  '<html lang="en">',
  "<head>",
  '<meta charset="UTF-8">',
  "<title>One-shots</title>",
  '<link rel="stylesheet" href="data:text/css,body{border-top:9px solid red}">',
  "<style>",
  "    body { max-width: 700px; margin: 0 auto; padding: 20px; }",
  "    button { text-transform: uppercase; }",
  "</style>",
  "</head>",
  "<body>",
  "<h1>One-shots</h1>",
  "<p><strong>LOGIC</strong> [Easy: Success] — It was plugged in.</p>",
  "</body>",
  "</html>",
].join("\n");

/** A chapter inside one wrapper, with an extra tag sharing a line. */
export const WRAPPED_CHAPTER = [
  "<blockquote>",
  "",
  "<p>The kettle clicks off.</p><hr>",
  "",
  "<p><strong>LOGIC</strong> [Easy: Success] — It was plugged in.</p>",
  "</blockquote>",
].join("\n");

/** The first-visit tips cover the workspace, so mark them as already seen. */
export async function skipTips(page: Page) {
  await page.addInitScript((key) => window.localStorage.setItem(key, "1"), TIPS_SEEN_KEY);
}

export const source = (page: Page): Locator => page.locator("textarea.editor-input");
export const preview = (page: Page): Locator => page.locator(".preview-pane");

/** Load text through the start page's file picker. */
export async function loadText(page: Page, text: string) {
  await page.goto("/");
  await page.locator('input[type="file"]').setInputFiles({
    name: "chapter.html",
    mimeType: "text/html",
    buffer: Buffer.from(text),
  });
  await expect(source(page)).toBeVisible();
}

export async function loadSample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try a sample" }).click();
  await expect(source(page)).toBeVisible();
}
