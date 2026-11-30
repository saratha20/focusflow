import { describe, expect, it } from 'vitest';
import type { Habit, HabitLog } from '../types';
import {
  allHabitsDone,
  allTimeStats,
  bestStreak,
  canTick,
  createHabit,
  currentStreak,
  dayState,
  HABIT_COLORS,
  habitGrid,
  habitLabel,
  habitStats,
  pickHabitColor,
  withHabitColors,
  streakLabel,
  withHabitDone,
} from './habits';

const TODAY = '2026-11-30'; // a Monday

/** A habit created at 9 AM on `createdOn` (local time). */
const habit = (id: string, createdOn = '2026-11-01', order = 0): Habit => {
  const [y, m, d] = createdOn.split('-').map(Number);
  const createdAt = new Date(y!, m! - 1, d!, 9).getTime();
  return { id, name: id, emoji: null, color: 'lemon', createdAt, order };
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
    expect(created).toEqual({
      id: 'new',
      name: 'Read',
      emoji: null,
      color: 'lilac', // both existing habits are lemon, so the next unused colour
      createdAt: 123,
      order: 5,
    });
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

describe('days done in a period', () => {
  const week = ['2026-11-23', '2026-11-29'] as const; // Mon–Sun, all in the past

  it('counts done days out of all days in a past week', () => {
    const h = habit('water');
    const stats = habitStats(h, logs('water', ['2026-11-23', '2026-11-25']), ...week, TODAY);
    expect(stats).toEqual({ done: 2, total: 7 });
  });

  it('does not count days before the habit was created', () => {
    const h = habit('water', '2026-11-27'); // created on Friday
    const stats = habitStats(h, logs('water', ['2026-11-27', '2026-11-28']), ...week, TODAY);
    expect(stats).toEqual({ done: 2, total: 3 });
  });

  it('does not count future days, and counts today only once it is ticked', () => {
    const h = habit('water');
    const thisWeek = ['2026-11-30', '2026-12-06'] as const;
    expect(habitStats(h, [], ...thisWeek, TODAY)).toEqual({ done: 0, total: 0 });
    expect(habitStats(h, logs('water', [TODAY]), ...thisWeek, TODAY)).toEqual({
      done: 1,
      total: 1,
    });
    // On Wednesday: Mon done, Tue missed, Wed not ticked yet → 1 of 2.
    expect(habitStats(h, logs('water', [TODAY]), ...thisWeek, '2026-12-02')).toEqual({
      done: 1,
      total: 2,
    });
  });

  it('cards count all time: from the day the habit was added up to today', () => {
    const h = habit('water', '2026-11-19'); // 11 past days (19–29 Nov) + today
    const ticks = logs('water', ['2026-11-19', '2026-11-20', '2026-11-29']);
    expect(allTimeStats(h, ticks, TODAY)).toEqual({ done: 3, total: 11 });
    // Ticking today adds today to both numbers.
    expect(allTimeStats(h, [...ticks, ...logs('water', [TODAY])], TODAY)).toEqual({
      done: 4,
      total: 12,
    });
    // A habit added today with nothing ticked yet: 0 / 0.
    expect(allTimeStats(habit('new', TODAY), [], TODAY)).toEqual({ done: 0, total: 0 });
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

describe('habit colours', () => {
  const coloured = (color: Habit['color']) => ({ ...habit('x'), color });

  it('picks the colour used least, so habits look different while colours are left', () => {
    expect(pickHabitColor([])).toBe('lemon');
    expect(pickHabitColor([coloured('lemon'), coloured('lilac')])).toBe('mint');
    const allFive = (['lemon', 'lilac', 'mint', 'peach', 'pink'] as const).map(coloured);
    expect(pickHabitColor(allFive)).toBe('sky'); // the 6th colour, so 6 habits all differ
    const allSix = [...allFive, coloured('sky')];
    expect(pickHabitColor(allSix)).toBe('lemon'); // all used once → start again
    expect(pickHabitColor([...allSix, coloured('lemon')])).toBe('lilac');
  });

  it('gives older habits without a colour one each, in the order they were added', () => {
    const { color: _unused, ...plain } = habit('a');
    void _unused;
    const old = [
      { ...plain, id: 'b', order: 1 },
      { ...plain, id: 'a', order: 0 },
      { ...habit('c'), color: 'lemon' as const, order: 2 },
    ];
    const result = withHabitColors(old);
    expect(result.map((h) => [h.id, h.color])).toEqual([
      ['b', 'mint'],
      ['a', 'lilac'],
      ['c', 'lemon'], // kept its own colour
    ]);
  });

  it('has six colours: Sky blue is back as the 6th, and existing colours are kept', () => {
    expect(HABIT_COLORS).toEqual(['lemon', 'lilac', 'mint', 'peach', 'pink', 'sky']);
    const sky = { ...habit('a'), color: 'sky' as const };
    expect(withHabitColors([sky, { ...habit('b'), color: 'pink' }]).map((h) => h.color)).toEqual([
      'sky',
      'pink',
    ]);
  });
});
