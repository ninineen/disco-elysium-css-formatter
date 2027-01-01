import { defineConfig, devices } from "@playwright/test";

// Its own port, so a dev server on 5173 is never tested by mistake.
const PORT = Number(process.env.E2E_PORT ?? 5187);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const VISUAL_TESTS = "**/visual.spec.ts";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  expect: { timeout: 5_000 },
  reporter: "line",
  // Only `npm run test:visual:update` may create or replace a picture.
  updateSnapshots: "none",
  use: {
    baseURL: BASE_URL,
  },
  // Each browser has its own way to let a test read the clipboard.
  projects: [
    {
      name: "chromium",
      testIgnore: VISUAL_TESTS,
      use: { ...devices["Desktop Chrome"], permissions: ["clipboard-read", "clipboard-write"] },
    },
    {
      name: "firefox",
      testIgnore: VISUAL_TESTS,
      use: {
        ...devices["Desktop Firefox"],
        launchOptions: { firefoxUserPrefs: { "dom.events.testing.asyncClipboard": true } },
      },
    },
    {
      name: "visual",
      testMatch: VISUAL_TESTS,
      use: {
        ...devices["Desktop Firefox"],
        deviceScaleFactor: 1,
        locale: "en-US",
        timezoneId: "Europe/Berlin",
        contextOptions: { reducedMotion: "reduce" },
      },
    },
  ],
  webServer: {
    command: `npm --prefix app run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
