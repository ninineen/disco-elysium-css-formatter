import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

// Deployed under /disco-elysium-css-formatter/ on GitHub Pages (project site).
export default defineConfig({
  base: "./",
  plugins: [react()],
  // Shown in the footer next to the changelog link.
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  build: {
    outDir: "../build",
    emptyOutDir: true,
  },
});
