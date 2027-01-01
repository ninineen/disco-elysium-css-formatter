import { expect, test, type Page } from "@playwright/test";
import { FULL_PAGE_CHAPTER, loadSample, loadText, preview, SHORT_LINE, skipTips, source } from "./helpers";

test.beforeEach(async ({ page }) => {
  await skipTips(page);
});

test.describe("preview width", () => {
  for (const width of [1280, 2560]) {
    test(`fills its pane with one short line at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await loadText(page, SHORT_LINE);
      await expect(preview(page)).toHaveText("Hi.");

      const { actual, expected } = await page.locator(".preview-pane-outer").evaluate((el) => {
        const pane = el.closest(".pane");
        if (!pane) throw new Error("The preview is not inside a .pane");
        const style = getComputedStyle(pane);
        const insets = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth];
        const taken = insets.reduce((sum, value) => sum + parseFloat(value), 0);
        return {
          actual: el.getBoundingClientRect().width,
          expected: pane.getBoundingClientRect().width - taken,
        };
      });

      expect(
        Math.abs(actual - expected),
        `Preview should be ${expected.toFixed(1)}px wide to fill its pane, but is ${actual.toFixed(1)}px`
      ).toBeLessThanOrEqual(1);
    });
  }
});

test("preview text keeps 16px from the edges of its box", async ({ page }) => {
  await loadText(page, SHORT_LINE);

  const gap = await preview(page)
    .locator("p")
    .evaluate((line) => {
      const box = line.closest(".preview-pane-outer")!.getBoundingClientRect();
      const text = line.getBoundingClientRect();
      return { left: text.left - box.left, right: box.right - text.right };
    });

  expect(gap.left, "Space on the left").toBeCloseTo(16, 0);
  expect(gap.right, "Space on the right").toBeGreaterThanOrEqual(15.5);
});

for (const width of [360, 390]) {
  test(`the Guide's diagram fits with its labels apart at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/#/guide");
    await expect(page.locator(".anatomy")).toBeVisible();

    const problems = await page.locator(".anatomy").evaluate((diagram) => {
      const frame = diagram.getBoundingClientRect();
      const labels = Array.from(diagram.querySelectorAll(".anatomy-label"), (el) => ({
        text: el.textContent,
        box: el.getBoundingClientRect(),
      }));
      const cutOff = labels
        .filter(({ box }) => box.left < frame.left || box.right > frame.right)
        .map(({ text }) => `"${text}" is cut off`);
      const overlapping = labels.flatMap((a, i) =>
        labels
          .slice(i + 1)
          .filter(
            (b) =>
              a.box.left < b.box.right &&
              b.box.left < a.box.right &&
              a.box.top < b.box.bottom &&
              b.box.top < a.box.bottom
          )
          .map((b) => `"${a.text}" overlaps "${b.text}"`)
      );
      const extra = diagram.scrollWidth - diagram.clientWidth;
      return [...cutOff, ...overlapping, ...(extra > 0 ? [`it is ${extra}px too wide`] : [])];
    });

    expect(problems).toEqual([]);
  });
}

// Skill, check and bench voice colors belong to the workskin, so they're left out.
test("ordinary text in the dark theme has enough contrast", async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem("de-formatter:theme", "dark"));
  await loadSample(page);
  const text = page.locator(
    [
      ".app-header h1",
      ".nav-btn:not(:has(svg))",
      ".btn:not(:disabled)",
      ".pane-label",
      ".formatter-saved",
      ".editor-line span",
      ".preview-pane > p:not(.de-convo)",
      ".app-footer a:not(.footer-kofi)",
    ].join(", ")
  );
  await expect(page.locator(".preview-pane > p").first()).toBeVisible();

  const tooFaint = await text.evaluateAll((elements) => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const rgba = (color: string) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      return canvas.getImageData(0, 0, 1, 1).data;
    };
    const luminance = (color: string) => {
      const [r, g, b] = Array.from(rgba(color).slice(0, 3), (value) => {
        const c = value / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const backgroundOf = (element: Element | null): string => {
      if (!element) return "white";
      const color = getComputedStyle(element).backgroundColor;
      return rgba(color)[3] === 255 ? color : backgroundOf(element.parentElement);
    };
    const faint = elements.flatMap((element) => {
      const levels = [luminance(getComputedStyle(element).color), luminance(backgroundOf(element))];
      const contrast = (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05);
      return contrast < 4.5 ? [`${element.className || element.tagName}: ${contrast.toFixed(2)}`] : [];
    });
    return [...new Set(faint)];
  });

  expect(tooFaint, "Text under 4.5:1").toEqual([]);
  await expect(source(page), "No pale outline").toHaveCSS("box-shadow", "none");
});

test("a chapter's own styles don't restyle the app", async ({ page }) => {
  const expectAppStyles = async () => {
    await expect(preview(page).locator("h1")).toHaveText("One-shots");
    const body = page.locator("body");
    expect((await body.boundingBox())?.width, "The app should be as wide as the window").toBe(1280);
    await expect(body).toHaveCSS("border-top-width", "0px");
    await expect(page.getByRole("button", { name: "Copy AO3 HTML" })).toHaveCSS("text-transform", "none");
  };
  await page.setViewportSize({ width: 1280, height: 900 });

  // Loading a file drops its styles, but they can still be typed or pasted in.
  await loadText(page, SHORT_LINE);
  await source(page).fill(FULL_PAGE_CHAPTER);
  await expectAppStyles();
  await expect(source(page)).toHaveValue(/max-width: 700px/);

  // Saved work is restored without going through the file picker.
  await page.reload();
  await expectAppStyles();
});

test.describe("no sideways scrolling at 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  async function expectNoSidewaysScroll(page: Page) {
    const { content, visible } = await page.evaluate(() => ({
      content: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      visible: document.documentElement.clientWidth,
    }));
    expect(content, `Page content is ${content}px wide on a ${visible}px screen`).toBeLessThanOrEqual(visible);
  }

  test("start page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Try a sample" })).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("editor", async ({ page }) => {
    await loadSample(page);
    await expect(preview(page).locator(".de-skill").first()).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test("Guide", async ({ page }) => {
    await page.goto("/#/guide");
    await expect(page).toHaveTitle(/^Guide/);
    await expect(page.locator("main h2").first()).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});
