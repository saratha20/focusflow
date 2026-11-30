// Date helpers. Every part of the app asks THIS file "what day is it?",
// so the "pretend date" for testing works everywhere at once.
import { addDays as addDaysFns, differenceInCalendarDays, format, isValid, parse } from 'date-fns';
import type { LocalDate, Timestamp } from '../types';

const LOCAL_DATE_FORMAT = 'yyyy-MM-dd';

/** Turns a JavaScript Date into "YYYY-MM-DD" using the user's local time zone. */
export function toLocalDate(date: Date): LocalDate {
  return format(date, LOCAL_DATE_FORMAT);
}

/** Turns "YYYY-MM-DD" into a Date at local midnight. */
export function fromLocalDate(day: LocalDate): Date {
  return parse(day, LOCAL_DATE_FORMAT, new Date());
}

/** True only for real calendar days written exactly as "YYYY-MM-DD" (e.g. not "2026-02-30"). */
export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = fromLocalDate(value);
  return isValid(date) && toLocalDate(date) === value;
}

/** Whole days from `from` to `to` (positive if `to` is later). */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return differenceInCalendarDays(fromLocalDate(to), fromLocalDate(from));
}

/** The day `n` days after `day` (use a negative n for earlier days). */
export function addDays(day: LocalDate, n: number): LocalDate {
  return toLocalDate(addDaysFns(fromLocalDate(day), n));
}

/** e.g. "Sunday, 29 November" — the date line on the Today screen. */
export function formatLongDate(day: LocalDate): string {
  return format(fromLocalDate(day), 'EEEE, d MMMM');
}

/** e.g. "2 Dec" — used for due dates on cards and in the pool. */
export function formatShortDate(day: LocalDate): string {
  return format(fromLocalDate(day), 'd MMM');
}

/** e.g. "29 Nov 2026, 2:05 PM" — when a backup was made. */
export function formatDateTime(time: Timestamp): string {
  return format(new Date(time), 'd MMM yyyy, h:mm a');
}

// ---------------------------------------------------------------------------
// Pretend date (for testing on Vercel preview links only)
// Adding ?today=2026-12-02 to a preview link makes the app act as if it is that day.
// ---------------------------------------------------------------------------

/**
 * Reads the pretend date from a URL query string like "?today=2026-12-02".
 * Returns null if the feature is switched off or the date is missing/invalid.
 */
export function parsePretendDate(search: string, enabled: boolean): LocalDate | null {
  if (!enabled) return null;
  const value = new URLSearchParams(search).get('today');
  return value && isValidLocalDate(value) ? value : null;
}

/**
 * The pretend date works on Vercel preview links and on Claude's development server,
 * but NEVER on the live (production) link.
 * Vercel provides VITE_VERCEL_ENV = "production" | "preview" | "development".
 */
function pretendDateAllowed(): boolean {
  return import.meta.env.DEV || import.meta.env.VITE_VERCEL_ENV === 'preview';
}

function currentPretendDate(): LocalDate | null {
  if (typeof window === 'undefined') return null;
  return parsePretendDate(window.location.search, pretendDateAllowed());
}

/** Today's date ("YYYY-MM-DD"), respecting the pretend date if one is set. */
export function todayLocal(): LocalDate {
  return currentPretendDate() ?? toLocalDate(new Date());
}

/**
 * The current moment in milliseconds. With a pretend date, the clock time stays real
 * but the day is shifted, so timer sessions land on the pretend day.
 */
export function nowMs(): Timestamp {
  const pretend = currentPretendDate();
  const real = Date.now();
  if (!pretend) return real;
  const shift = daysBetween(toLocalDate(new Date(real)), pretend);
  return addDaysFns(new Date(real), shift).getTime(); // date-fns handles daylight-saving changes
}

/** True when a pretend date is active (so the app can show a small "Pretend date" banner). */
export function isPretendDateActive(): boolean {
  return currentPretendDate() !== null;
}
