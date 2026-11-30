import { describe, expect, it } from 'vitest';
import {
  BIN_DAYS,
  daysInBin,
  daysLeftInBin,
  deletedAgoText,
  deletesInText,
  expiredBinIds,
  sortBin,
} from './bin';
import type { DeletedTask, Task } from '../types';

const at = (day: number, hour = 12) => new Date(2026, 10, day, hour).getTime(); // November 2026
const item = (id: string, deletedAt: number): DeletedTask => ({
  task: { id, title: id } as Task,
  deletedAt,
});

describe('days in the bin', () => {
  it('counts calendar days since deleting', () => {
    expect(daysInBin(item('a', at(29, 23)), '2026-11-29')).toBe(0);
    expect(daysInBin(item('a', at(28, 23)), '2026-11-29')).toBe(1);
    expect(daysInBin(item('a', at(27)), '2026-11-29')).toBe(2);
  });

  it('says "Deleted 2 days ago" and "Deletes in 28 days"', () => {
    const twoDays = item('a', at(27));
    expect(deletedAgoText(twoDays, '2026-11-29')).toBe('Deleted 2 days ago');
    expect(deletesInText(twoDays, '2026-11-29')).toBe('Deletes in 28 days');
    expect(daysLeftInBin(twoDays, '2026-11-29')).toBe(28);
  });

  it('has friendly words for today, yesterday and the last day', () => {
    expect(deletedAgoText(item('a', at(29)), '2026-11-29')).toBe('Deleted today');
    expect(deletesInText(item('a', at(29)), '2026-11-29')).toBe(`Deletes in ${BIN_DAYS} days`);
    expect(deletedAgoText(item('a', at(28)), '2026-11-29')).toBe('Deleted yesterday');
    // Deleted on 1 Nov → on 30 Nov it has 1 day left.
    expect(deletesInText(item('a', at(1)), '2026-11-30')).toBe('Deletes tomorrow');
  });
});

describe('expiredBinIds', () => {
  it('returns tasks that have been in the bin for 30 days or more', () => {
    const bin = [item('29 days', at(1)), item('30 days', at(1)), item('fresh', at(29))];
    expect(expiredBinIds(bin, '2026-11-30')).toEqual([]);
    expect(expiredBinIds(bin, '2026-12-01')).toEqual(['29 days', '30 days']);
  });
});

describe('sortBin', () => {
  it('shows the most recently deleted first', () => {
    const bin = [item('old', at(10)), item('new', at(20)), item('middle', at(15))];
    expect(sortBin(bin).map((d) => d.task.id)).toEqual(['new', 'middle', 'old']);
  });
});
