/**
 * When work was last saved, in words: "today at 9:41 PM", "yesterday at
 * 11:02 AM", "Dec 3 at 9:41 PM" (with the year if it isn't this year).
 */
export function formatSavedTime(savedAt: number, now: number = Date.now(), locale?: string): string {
  const saved = new Date(savedAt);
  const today = new Date(now);
  const time = saved.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });

  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const daysAgo = Math.round((startOfDay(today) - startOfDay(saved)) / 86_400_000);
  if (daysAgo === 0) return `today at ${time}`;
  if (daysAgo === 1) return `yesterday at ${time}`;

  const date = saved.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    ...(saved.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }),
  });
  return `${date} at ${time}`;
}
