/*
 * Date helpers. Dates are stored as local-time `YYYY-MM-DD` strings so that
 * "today" always means the user's calendar day, never the UTC one. Every
 * function takes its inputs explicitly; nothing reads the clock.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Formats a Date as a local `YYYY-MM-DD` string (never via toISOString, which is UTC). */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today's local date for the given clock. */
export function todayISO(now: () => Date): string {
  return toISODate(now());
}

/** True for a well-formed `YYYY-MM-DD` string. */
export function isISODate(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE.test(value);
}

/** Parses `YYYY-MM-DD` into a local Date at midnight. */
export function fromISODate(iso: string): Date {
  const match = ISO_DATE.exec(iso);
  if (!match) throw new Error(`Invalid ISO date: ${iso}`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Adds (or subtracts) whole days, handling month/year ends and DST. */
export function addDays(iso: string, n: number): string {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Lexicographic compare works for zero-padded ISO dates: <0, 0 or >0. */
export function compareISO(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const ms = fromISODate(to).getTime() - fromISODate(from).getTime();
  return Math.round(ms / 86_400_000);
}

/**
 * Human label relative to `today`: "Today", "Tomorrow", "Yesterday", a weekday
 * name within the next 6 days, otherwise a short date ("Jan 5", or "Jan 5, 2027"
 * when the year differs).
 */
export function formatRelative(iso: string, today: string, locale = 'en-US'): string {
  const diff = daysBetween(today, iso);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const date = fromISODate(iso);
  if (diff > 1 && diff < 7) {
    return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date);
  }
  const sameYear = iso.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}
