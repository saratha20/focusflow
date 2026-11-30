import { describe, expect, it } from 'vitest';
import type { Habit, HabitLog } from '../types';
import {
  allHabitsDone,
  bestStreak,
  canTick,
  createHabit,
  currentStreak,
  dayState,
  habitGrid,
  habitLabel,
  habitStats,
  overallStats,
  streakLabel,
  withHabitDone,
} from './habits';

const TODAY = '2026-11-30'; // a Monday

/** A habit created at 9 AM on `createdOn` (local time). */
const habit = (id: string, createdOn = '2026-11-01', order = 0): Habit => {
  const [y, m, d] = createdOn.split('-').map(Number);
  return { id, name: id, emoji: null, createdAt: new Date(y!, m! - 1, d!, 9).getTime(), order };
};

const logs = (habitId: string, days: string[]): HabitLog[] =>
  days.map((date) => ({ habitId, date, tickedAt: 1 }));

describe('createHabit', () => {
  it('trims the name, drops an empty emoji and goes after existing habits', () => {
    const existing = [habit('a', '2026-11-01', 0), habit('b', '2026-11-01', 4)];
    const created = createHabit(
      { name: '  Read  ', emoji: '  ' },
      { now: 123, existing, newId: () => 'new' },
    );
    expect(created).toEqual({ id: 'new', name: 'Read', emoji: null, createdAt: 123, order: 5 });
  });
});

describe('ticking', () => {
  it('ticks and unticks one day without touching others', () => {
    let list = logs('water', ['2026-11-28']);
    list = withHabitDone(list, 'water', TODAY, true, 99);
    expect(list).toHaveLength(2);
    list = withHabitDone(list, 'water', TODAY, true, 100); // ticking twice keeps one row
    expect(list).toHaveLength(2);
    list = withHabitDone(list, 'water', '2026-11-28', false, 101);
    expect(list).toEqual([{ habitId: 'water', date: TODAY, tickedAt: 100 }]);
  });

  it('allows today and past days, but not future days or days before the habit existed', () => {
    const h = habit('water', '2026-11-20');
    expect(canTick(h, TODAY, TODAY)).toBe(true);
    expect(canTick(h, '2026-11-20', TODAY)).toBe(true);
    expect(canTick(h, '2026-12-01', TODAY)).toBe(false);
    expect(canTick(h, '2026-11-19', TODAY)).toBe(false);
  });
});

describe('streaks', () => {
  const h = habit('water');

  it('counts days in a row ending today', () => {
    expect(currentStreak(h, logs('water', ['2026-11-28', '2026-11-29', TODAY]), TODAY)).toBe(3);
  });

  it('stays alive while today is not ticked yet (counts from yesterday)', () => {
    expect(currentStreak(h, logs('water', ['2026-11-28', '2026-11-29']), TODAY)).toBe(2);
  });

  it('is broken by a missed day', () => {
    expect(currentStreak(h, logs('water', ['2026-11-27', '2026-11-28']), TODAY)).toBe(0);
    expect(currentStreak(h, logs('water', ['2026-11-26', '2026-11-28', '2026-11-29']), TODAY)).toBe(
      2,
    );
  });

  it("only counts this habit's ticks", () => {
    expect(currentStreak(h, logs('other', ['2026-11-29', TODAY]), TODAY)).toBe(0);
  });

  it('works across a month change', () => {
    const days = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'];
    expect(currentStreak(h, logs('water', days), '2026-12-02')).toBe(4);
  });

  it('best streak finds the longest run, even if it is over', () => {
    const days = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-10', TODAY];
    expect(bestStreak(h, logs('water', days), TODAY)).toBe(4);
    expect(bestStreak(h, [], TODAY)).toBe(0);
  });

  it('best streak ignores ticks in the future (e.g. after a pretend date)', () => {
    expect(bestStreak(h, logs('water', ['2026-12-01', '2026-12-02', '2026-12-03']), TODAY)).toBe(0);
  });

  it('streak labels read naturally', () => {
    expect(streakLabel(0)).toBe('No streak yet');
    expect(streakLabel(1)).toBe('🔥 1 day in a row');
    expect(streakLabel(5)).toBe('🔥 5 days in a row');
  });
});

describe('completion %', () => {
  const week = ['2026-11-23', '2026-11-29'] as const; // Mon–Sun, all in the past

  it('counts done days out of all days in a past week', () => {
    const h = habit('water');
    const stats = habitStats(h, logs('water', ['2026-11-23', '2026-11-25']), ...week, TODAY);
    expect(stats).toEqual({ done: 2, total: 7, percent: 29 });
  });

  it('does not count days before the habit was created', () => {
    const h = habit('water', '2026-11-27'); // created on Friday
    const stats = habitStats(h, logs('water', ['2026-11-27', '2026-11-28']), ...week, TODAY);
    expect(stats).toEqual({ done: 2, total: 3, percent: 67 });
  });

  it('does not count future days, and counts today only once it is ticked', () => {
    const h = habit('water');
    const thisWeek = ['2026-11-30', '2026-12-06'] as const;
    expect(habitStats(h, [], ...thisWeek, TODAY)).toEqual({ done: 0, total: 0, percent: null });
    expect(habitStats(h, logs('water', [TODAY]), ...thisWeek, TODAY)).toEqual({
      done: 1,
      total: 1,
      percent: 100,
    });
    // On Wednesday: Mon done, Tue missed, Wed not ticked yet → 1 of 2.
    expect(habitStats(h, logs('water', [TODAY]), ...thisWeek, '2026-12-02')).toEqual({
      done: 1,
      total: 2,
      percent: 50,
    });
  });

  it('overall score adds up every habit', () => {
    const habits = [habit('water'), habit('read')];
    const all = [
      ...logs('water', ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26']),
      ...logs('read', ['2026-11-23', '2026-11-24', '2026-11-25']),
    ];
    expect(overallStats(habits, all, ...week, TODAY)).toEqual({ done: 7, total: 14, percent: 50 });
    expect(overallStats([], [], ...week, TODAY).percent).toBeNull();
  });
});

describe('all done today', () => {
  it('is true only when every habit is ticked today', () => {
    const habits = [habit('water'), habit('read')];
    expect(allHabitsDone(habits, logs('water', [TODAY]), TODAY)).toBe(false);
    expect(
      allHabitsDone(habits, [...logs('water', [TODAY]), ...logs('read', [TODAY])], TODAY),
    ).toBe(true);
    expect(allHabitsDone([], [], TODAY)).toBe(false);
  });
});

describe('grids', () => {
  it('gives every square the right state', () => {
    const h = habit('water', '2026-11-28');
    const ticked = logs('water', ['2026-11-28']);
    expect(dayState(h, ticked, '2026-11-27', TODAY)).toBe('before');
    expect(dayState(h, ticked, '2026-11-28', TODAY)).toBe('done');
    expect(dayState(h, ticked, '2026-11-29', TODAY)).toBe('missed');
    expect(dayState(h, ticked, TODAY, TODAY)).toBe('open');
    expect(dayState(h, ticked, '2026-12-01', TODAY)).toBe('future');
  });

  it('makes one row per habit in the order they were added', () => {
    const rows = habitGrid(
      [habit('second', '2026-11-01', 1), habit('first', '2026-11-01', 0)],
      logs('first', [TODAY]),
      [TODAY, '2026-12-01'],
      TODAY,
    );
    expect(rows.map((r) => r.habit.id)).toEqual(['first', 'second']);
    expect(rows[0]!.cells.map((c) => c.state)).toEqual(['done', 'future']);
    expect(rows[1]!.cells.map((c) => c.state)).toEqual(['open', 'future']);
  });

  it('labels a habit with its emoji when it has one', () => {
    expect(habitLabel({ name: 'Water', emoji: '💧' })).toBe('💧 Water');
    expect(habitLabel({ name: 'Water', emoji: null })).toBe('Water');
  });
});
