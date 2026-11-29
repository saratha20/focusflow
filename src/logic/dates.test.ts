import { describe, expect, it } from 'vitest';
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
