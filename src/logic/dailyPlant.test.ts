import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { PLANTS, plantForDate } from './dailyPlant';

describe('plantForDate', () => {
  it('gives the same picture all day for the same date', () => {
    expect(plantForDate('2026-12-02')).toBe(plantForDate('2026-12-02'));
  });

  it('changes from one day to the next', () => {
    expect(plantForDate('2026-12-03')).not.toBe(plantForDate('2026-12-02'));
  });

  it('shows all 7 pictures over any 7 days in a row', () => {
    const week = Array.from({ length: 7 }, (_, i) => plantForDate(addDays('2026-11-30', i)));
    expect(new Set(week).size).toBe(7);
    expect([...week].sort()).toEqual([...PLANTS].sort());
  });

  it('works for dates before 1970 too', () => {
    expect(PLANTS).toContain(plantForDate('1969-12-25'));
  });
});
