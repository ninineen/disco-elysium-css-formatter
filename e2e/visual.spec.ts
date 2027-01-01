import { expect, test, type Page } from "@playwright/test";
import { loadSample, preview, skipTips } from "./helpers";

const THEME_KEY = "de-formatter:theme";
const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 844 };

async function openStart(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Try a sample" })).toBeVisible();
}

async function openEditor(page: Page) {
  await loadSample(page);
  await expect(preview(page).locator(".de-skill").first()).toBeVisible();
  await expect(page.getByText("Saved today at 2:30 PM")).toBeVisible();
}

async function openMenu(page: Page) {
  await openEditor(page);
  await preview(page).locator("p", { hasText: "LOGIC" }).first().click();
  await expect(page.getByRole("menu", { name: "Line formatting" })).toBeVisible();
}

async function openGuide(page: Page) {
  await page.goto("/#/guide");
  await expect(page).toHaveTitle(/^Guide/);
  await expect(page.locator("main h2").first()).toBeVisible();
}

test.skip(process.platform !== "darwin", "The saved pictures are from a Mac; other systems draw text differently.");

// Every page is pictured in both themes and both sizes, but not in every pairing.
const PICTURES = [
  { name: "start-desktop-light", open: openStart, viewport: DESKTOP, theme: "light", fullPage: true },
  { name: "start-phone-dark", open: openStart, viewport: PHONE, theme: "dark", fullPage: true },
  { name: "editor-desktop-dark", open: openEditor, viewport: DESKTOP, theme: "dark", fullPage: true },
  { name: "editor-phone-light", open: openEditor, viewport: PHONE, theme: "light", fullPage: true },
  // The menu is placed against the window, so picture only what the window shows.
  { name: "menu-desktop-light", open: openMenu, viewport: DESKTOP, theme: "light", fullPage: false },
  { name: "menu-phone-dark", open: openMenu, viewport: PHONE, theme: "dark", fullPage: false },
  { name: "guide-desktop-dark", open: openGuide, viewport: DESKTOP, theme: "dark", fullPage: true },
  { name: "guide-phone-light", open: openGuide, viewport: PHONE, theme: "light", fullPage: true },
] as const;

for (const { name, open, viewport, theme, fullPage } of PICTURES) {
  test(name, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.clock.setFixedTime(new Date("2026-12-04T14:30:00+01:00"));
    await skipTips(page);
    await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [THEME_KEY, theme] as const);

    await open(page);
    await page.mouse.move(0, 0); // no hover highlights

    await expect(page).toHaveScreenshot(`${name}.png`, {
      fullPage,
      mask: [page.locator(".footer-version-number")],
      // Room for a few stray edge pixels in text; any real change is far bigger.
      maxDiffPixels: 100,
    });
  });
}
