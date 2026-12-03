import { formatSavedTime } from "./savedTime";

const NOW = new Date(2026, 11, 3, 21, 41).getTime();

describe("formatSavedTime", () => {
  it("says today for a save earlier the same day", () => {
    const saved = new Date(2026, 11, 3, 9, 5).getTime();

    const result = formatSavedTime(saved, NOW, "en-US");

    expect(result).toBe("today at 9:05 AM");
  });

  it("says yesterday for a save late the previous evening", () => {
    const saved = new Date(2026, 11, 2, 23, 59).getTime();

    const result = formatSavedTime(saved, NOW, "en-US");

    expect(result).toBe("yesterday at 11:59 PM");
  });

  it("gives the month and day for an older save this year", () => {
    const saved = new Date(2026, 10, 28, 14, 30).getTime();

    const result = formatSavedTime(saved, NOW, "en-US");

    expect(result).toBe("Nov 28 at 2:30 PM");
  });

  it("adds the year for a save from a previous year", () => {
    const saved = new Date(2025, 11, 31, 8, 0).getTime();

    const result = formatSavedTime(saved, NOW, "en-US");

    expect(result).toBe("Dec 31, 2025 at 8:00 AM");
  });

  it("follows the given locale's clock", () => {
    const saved = new Date(2026, 11, 3, 21, 7).getTime();

    const result = formatSavedTime(saved, NOW, "en-GB");

    expect(result).toBe("today at 21:07");
  });
});
