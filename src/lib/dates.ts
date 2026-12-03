import type { ISODate } from '../data/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as "YYYY-MM-DD" (not UTC, so late nights count as the right day). */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

/** Parse "YYYY-MM-DD" as a local date (noon, to dodge daylight-saving edge cases). */
export function parseISODate(date: ISODate): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isValidISODate(date: unknown): date is ISODate {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  return toISODate(parseISODate(date)) === date;
}

/** "Wednesday, December 3" */
export function formatLongDate(date: ISODate): string {
  return parseISODate(date).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/** "Wed, Dec 3" (adds the year if it isn't this year) */
export function formatShortDate(date: ISODate): string {
  const d = parseISODate(date);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** "Today", "Yesterday", or the short date. */
export function friendlyDate(date: ISODate): string {
  const today = todayISO();
  if (date === today) return 'Today';
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (date === toISODate(y)) return 'Yesterday';
  return formatShortDate(date);
}
