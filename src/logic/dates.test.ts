import { describe, expect, it } from 'vitest';
import * as d from './dates';
import {
  addDays,
  daysBetween,
  formatLongDate,
  formatShortDate,
  isValidLocalDate,
  parsePretendDate,
  toLocalDate,
} from './dates';

describe('toLocalDate', () => {
  it('writes the local calendar day as YYYY-MM-DD', () => {
    expect(toLocalDate(new Date(2026, 10, 29, 23, 59))).toBe('2026-11-29');
    expect(toLocalDate(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
  });
});

describe('isValidLocalDate', () => {
  it('accepts real days', () => {
    expect(isValidLocalDate('2026-11-29')).toBe(true);
    expect(isValidLocalDate('2028-02-29')).toBe(true); // leap year
  });
  it('rejects impossible days and wrong formats', () => {
    expect(isValidLocalDate('2026-02-30')).toBe(false);
    expect(isValidLocalDate('2026-13-01')).toBe(false);
    expect(isValidLocalDate('29-11-2026')).toBe(false);
    expect(isValidLocalDate('2026-1-5')).toBe(false);
    expect(isValidLocalDate('')).toBe(false);
  });
});

describe('daysBetween', () => {
  it('counts calendar days', () => {
    expect(daysBetween('2026-11-29', '2026-11-29')).toBe(0);
    expect(daysBetween('2026-11-26', '2026-11-29')).toBe(3);
    expect(daysBetween('2026-11-29', '2026-11-26')).toBe(-3);
  });
  it('works across month and year ends', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  });
});

describe('addDays', () => {
  it('moves forwards and backwards', () => {
    expect(addDays('2026-11-29', 1)).toBe('2026-11-30');
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
});

describe('formatLongDate', () => {
  it('matches the mockup date line', () => {
    expect(formatLongDate('2026-11-29')).toBe('Sunday, 29 November');
  });
});

describe('parsePretendDate', () => {
  it('reads ?today= when the feature is allowed', () => {
    expect(parsePretendDate('?today=2026-12-02', true)).toBe('2026-12-02');
    expect(parsePretendDate('?x=1&today=2026-12-02', true)).toBe('2026-12-02');
  });
  it('is ignored when the feature is switched off (live site)', () => {
    expect(parsePretendDate('?today=2026-12-02', false)).toBeNull();
  });
  it('ignores missing or invalid dates', () => {
    expect(parsePretendDate('', true)).toBeNull();
    expect(parsePretendDate('?today=tomorrow', true)).toBeNull();
    expect(parsePretendDate('?today=2026-02-30', true)).toBeNull();
  });
});

describe('formatShortDate', () => {
  it('matches the mockup due-date style', () => {
    expect(formatShortDate('2026-12-02')).toBe('2 Dec');
  });
});

// Weeks and months for the Habits tab. 30 Nov 2026 is a Monday.

describe('weeks and months', () => {
  it('weeks start on Monday', () => {
    expect(d.startOfWeek('2026-11-30')).toBe('2026-11-30'); // Monday
    expect(d.startOfWeek('2026-12-06')).toBe('2026-11-30'); // Sunday
    expect(d.startOfWeek('2026-11-29')).toBe('2026-11-23'); // Sunday the week before
  });

  it('lists the seven days of a week, across a month change', () => {
    expect(d.weekDays('2026-12-02')).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
  });

  it('lists every day of a month (leap years too)', () => {
    expect(d.monthDays('2026-11-17')).toHaveLength(30);
    expect(d.monthDays('2026-11-17')[0]).toBe('2026-11-01');
    expect(d.monthDays('2028-02-10')).toHaveLength(29);
    expect(d.monthDays('2026-12-31').at(-1)).toBe('2026-12-31');
  });

  it('moves between months, across a year change', () => {
    expect(d.addMonths('2026-12-15', 1)).toBe('2027-01-01');
    expect(d.addMonths('2026-01-31', -1)).toBe('2025-12-01');
    expect(d.startOfMonth('2026-11-29')).toBe('2026-11-01');
  });

  it('daysInRange includes both ends, and is empty when backwards', () => {
    expect(d.daysInRange('2026-11-29', '2026-12-01')).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
    ]);
    expect(d.daysInRange('2026-12-01', '2026-11-29')).toEqual([]);
  });

  it('formats week ranges and month names', () => {
    expect(d.formatWeekRange('2026-11-30', '2026-11-30')).toBe('30 Nov – 6 Dec');
    expect(d.formatWeekRange('2026-12-28', '2026-12-30')).toBe('28 Dec – 3 Jan 2027');
    expect(d.formatMonthYear('2026-11-30')).toBe('November 2026');
    expect(d.formatWeekdayShort('2026-11-30')).toBe('Mon');
  });
});
