import { execFileSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const REPO = "ninineen/disco-elysium-css-formatter";
const ROOT = path.resolve(__dirname, "..");

/**
 * The body of one version's section in a Keep a Changelog file: everything
 * under "## [1.0.0] - date" up to the next version heading or the link
 * references at the bottom. Null if the version has no section.
 */
export function releaseNotes(changelog: string, version: string): string | null {
  const lines = changelog.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");
  const heading = new RegExp(`^## \\[${version.replace(/\./g, "\\.")}\\]`);
  const start = lines.findIndex((line) => heading.test(line));
  if (start === -1) return null;

  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^## \[/.test(line) || /^\[[^\]]+\]:\s/.test(line));
  const body = (end === -1 ? rest : rest.slice(0, end)).join("\n").trim();
  return body === "" ? null : body;
}

/** "v1.0.0" style tag for a package version. */
export function tagFor(version: string): string {
  return `v${version}`;
}

function readVersion(file: string): string {
  return (JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8")) as { version: string }).version;
}

function run(cmd: string, args: string[], quiet = false): string {
  return execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: quiet ? "pipe" : ["ignore", "pipe", "inherit"] }).trim();
}

function succeeds(cmd: string, args: string[]): boolean {
  try {
    execFileSync(cmd, args, { cwd: ROOT, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function main() {
  const dryRun = process.argv.includes("--dry-run");
  const say = (message: string) => process.stdout.write(`${message}\n`);
  const act = (description: string, cmd: string, args: string[]) => {
    say(`${dryRun ? "[dry run] would " : ""}${description}`);
    if (!dryRun) run(cmd, args);
  };

  // The footer shows app/package.json's version, so that's the one released.
  const version = readVersion("app/package.json");
  const rootVersion = readVersion("package.json");
  if (rootVersion !== version) {
    say(`Note: package.json says ${rootVersion} but app/package.json says ${version}. Releasing ${version}.`);
  }
  const tag = tagFor(version);

  const notes = releaseNotes(fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8"), version);
  if (notes === null) {
    say(`No "## [${version}]" section in CHANGELOG.md, so there's nothing to release. Add one, then run npm run release.`);
    process.exitCode = 1;
    return;
  }

  if (run("git", ["status", "--porcelain"], true) !== "") {
    say(`Uncommitted changes: commit them first so ${tag} matches what was deployed, then run npm run release.`);
    if (!dryRun) {
      process.exitCode = 1;
      return;
    }
    say("[dry run] carrying on to show the rest.");
  }

  if (succeeds("git", ["rev-parse", "--verify", "--quiet", `refs/tags/${tag}`])) {
    say(`Tag ${tag} already exists, leaving it as is.`);
  } else {
    act(`tag this commit as ${tag}`, "git", ["tag", "-a", tag, "-m", `Release ${tag}`]);
  }
  act(`push ${tag} to GitHub`, "git", ["push", "origin", tag]);

  const notesFile = path.join(os.tmpdir(), `release-notes-${tag}.md`);
  fs.writeFileSync(notesFile, `${notes}\n`, "utf8");

  if (!succeeds("gh", ["--version"])) {
    say(`\nThe GitHub CLI (gh) isn't installed, so make the release on the website:`);
    say(`  https://github.com/${REPO}/releases/new?tag=${tag}&title=${tag}`);
    say(`  Paste the notes from ${notesFile}`);
    return;
  }

  if (succeeds("gh", ["release", "view", tag, "--repo", REPO])) {
    say(`GitHub release ${tag} already exists, nothing more to do.`);
    return;
  }
  act(`create GitHub release ${tag} from the CHANGELOG notes`, "gh", [
    "release", "create", tag, "--repo", REPO, "--title", tag, "--notes-file", notesFile, "--verify-tag",
  ]);
  if (dryRun) say(`\nNotes that would be used (${notesFile}):\n\n${notes}`);
}

if (require.main === module) main();
