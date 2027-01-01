import * as fs from "fs";
import * as path from "path";
import { JSDOM } from "jsdom";

export { skillClass, checkClass, transformLine, transformDocument } from "../app/src/core/transform";
import { cleanHtml } from "../app/src/core/cleanHtml";
import { transformDocument } from "../app/src/core/transform";

function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    process.stderr.write("Usage: ts-node format.ts <input.html>\n");
    process.exit(1);
  }

  const absInput = path.resolve(inputPath);
  if (!fs.existsSync(absInput)) {
    process.stderr.write(`File not found: ${absInput}\n`);
    process.exit(1);
  }

  const raw = fs.readFileSync(absInput, "utf8");
  // Same pipeline as the web app: HTML from other editors is cleaned, plain
  // text gets paragraphs, entities are decoded, then every line is colored.
  const out = transformDocument(cleanHtml(raw, new JSDOM("").window));

  const ext = path.extname(absInput);
  const base = absInput.slice(0, -ext.length);
  const outputPath = `${base}.formatted${ext}`;

  fs.writeFileSync(outputPath, out, "utf8");
  process.stdout.write(`Written: ${outputPath}\n`);
}

if (require.main === module) main();
