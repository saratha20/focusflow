import { describe, expect, it } from 'vitest';
import { detectPriority, priorityRank } from './priority';

describe('detectPriority', () => {
  it('is Medium by default', () => {
    expect(detectPriority('Call mom')).toEqual({ priority: 'medium', word: null });
  });

  it('pre-selects High for urgent words, in any case and with punctuation', () => {
    expect(detectPriority('URGENT: reply to client')).toEqual({ priority: 'high', word: 'urgent' });
    expect(detectPriority('Send invoice asap!')).toEqual({ priority: 'high', word: 'asap' });
    expect(detectPriority('Important meeting prep').priority).toBe('high');
    expect(detectPriority('Fix critical bug').priority).toBe('high');
  });

  it('only matches whole words', () => {
    expect(detectPriority('Unimportant chores').priority).toBe('medium');
    expect(detectPriority('Insurgent novel').priority).toBe('medium');
  });
});

describe('priorityRank', () => {
  it('orders High, then Medium, then Low', () => {
    expect(priorityRank('high')).toBeLessThan(priorityRank('medium'));
    expect(priorityRank('medium')).toBeLessThan(priorityRank('low'));
  });
});
