import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { QUOTES, quoteForDate } from './quotes';

describe('quoteForDate', () => {
  it('gives the same quote all day (same date → same quote)', () => {
    expect(quoteForDate('2026-11-29')).toEqual(quoteForDate('2026-11-29'));
  });

  it('changes the quote from one day to the next', () => {
    let day = '2026-11-29';
    for (let i = 0; i < 60; i++) {
      const next = addDays(day, 1);
      expect(quoteForDate(next)).not.toEqual(quoteForDate(day));
      day = next;
    }
  });

  it('shows every quote once before repeating', () => {
    const seen = new Set<string>();
    for (let i = 0; i < QUOTES.length; i++) seen.add(quoteForDate(addDays('2026-11-29', i)).text);
    expect(seen.size).toBe(QUOTES.length);
    expect(quoteForDate(addDays('2026-11-29', QUOTES.length))).toEqual(quoteForDate('2026-11-29'));
  });

  it('works across month and year ends, and for days before 1970', () => {
    expect(quoteForDate('2026-12-31')).not.toEqual(quoteForDate('2027-01-01'));
    expect(QUOTES).toContainEqual(quoteForDate('1969-12-31'));
  });

  it('uses the list it is given', () => {
    const list = [
      { text: 'A', author: null },
      { text: 'B', author: 'Someone' },
    ];
    expect(quoteForDate('1970-01-01', list).text).toBe('A');
    expect(quoteForDate('1970-01-02', list).text).toBe('B');
    expect(quoteForDate('1970-01-03', list).text).toBe('A');
  });

  it('has no empty or duplicate quotes', () => {
    const texts = QUOTES.map((q) => q.text.trim());
    expect(texts.every((t) => t.length > 0)).toBe(true);
    expect(new Set(texts).size).toBe(texts.length);
  });
});
