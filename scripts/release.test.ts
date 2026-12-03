import { releaseNotes, tagFor } from "./release";

const CHANGELOG = `﻿# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [1.0.0] - 2026-12-04

First full release.

### Added

- Red bars for lines to check.

### Fixed

- The CLI runs again.

## [0.5.0] - 2026-12-03

### Added

- Light/dark toggle.

[unreleased]: https://github.com/o/r/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/o/r/releases/tag/v1.0.0
`;

describe("releaseNotes", () => {
  it("returns one version's section without its heading", () => {
    const notes = releaseNotes(CHANGELOG, "1.0.0");

    expect(notes).toBe(
      "First full release.\n\n### Added\n\n- Red bars for lines to check.\n\n### Fixed\n\n- The CLI runs again."
    );
  });

  it("stops at the link references after the last version", () => {
    const notes = releaseNotes(CHANGELOG, "0.5.0");

    expect(notes).toBe("### Added\n\n- Light/dark toggle.");
  });

  it("returns null for a version with no section", () => {
    const notes = releaseNotes(CHANGELOG, "2.0.0");

    expect(notes).toBeNull();
  });

  it("returns null for an empty section", () => {
    const notes = releaseNotes(CHANGELOG, "Unreleased");

    expect(notes).toBeNull();
  });

  it("treats dots in the version literally", () => {
    const notes = releaseNotes("## [1x0x0] - 2026-01-01\n\n- Wrong one.\n", "1.0.0");

    expect(notes).toBeNull();
  });

  it("handles Windows line endings", () => {
    const notes = releaseNotes("## [1.0.0] - 2026-12-04\r\n\r\n- Fine.\r\n", "1.0.0");

    expect(notes).toBe("- Fine.");
  });
});

describe("tagFor", () => {
  it("prefixes the version with v", () => {
    expect(tagFor("1.0.0")).toBe("v1.0.0");
  });
});
