// Habits and habit ticks in storage.ts.
import { describe, expect, it } from 'vitest';
import {
  deleteHabit,
  exportBackup,
  getHabitLogs,
  getHabits,
  importBackup,
  saveHabit,
  setHabitDone,
} from './storage';
import type { Habit } from './types';

const habit = (id: string, name = id): Habit => ({
  id,
  name,
  emoji: '💧',
  createdAt: 1,
  order: 0,
});

describe('habit storage', () => {
  it('starts empty, then saves and updates habits by id', async () => {
    expect(await getHabits()).toEqual([]);
    await saveHabit(habit('a'));
    await saveHabit(habit('b'));
    await saveHabit(habit('a', 'Renamed'));
    const saved = await getHabits();
    expect(saved).toHaveLength(2);
    expect(saved.find((h) => h.id === 'a')?.name).toBe('Renamed');
  });

  it('ticks and unticks one day (ticking twice keeps one tick)', async () => {
    await setHabitDone('a', '2026-11-29', true, 10);
    await setHabitDone('a', '2026-11-29', true, 11);
    await setHabitDone('a', '2026-11-30', true, 12);
    expect(await getHabitLogs()).toHaveLength(2);
    await setHabitDone('a', '2026-11-29', false, 13);
    expect(await getHabitLogs()).toEqual([{ habitId: 'a', date: '2026-11-30', tickedAt: 12 }]);
  });

  it('can load only the ticks between two days', async () => {
    for (const day of ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01']) {
      await setHabitDone('a', day, true, 1);
    }
    const logs = await getHabitLogs('2026-11-29', '2026-11-30');
    expect(logs.map((l) => l.date)).toEqual(['2026-11-29', '2026-11-30']);
  });

  it('deleting a habit also deletes its ticks, and leaves other habits alone', async () => {
    await saveHabit(habit('a'));
    await saveHabit(habit('b'));
    await setHabitDone('a', '2026-11-29', true, 1);
    await setHabitDone('b', '2026-11-29', true, 1);
    await deleteHabit('a');
    expect((await getHabits()).map((h) => h.id)).toEqual(['b']);
    expect((await getHabitLogs()).map((l) => l.habitId)).toEqual(['b']);
  });

  it('copes with damaged data', async () => {
    localStorage.setItem('focusflow:habits', '{not json');
    localStorage.setItem('focusflow:habitLogs', JSON.stringify({ oops: true }));
    expect(await getHabits()).toEqual([]);
    expect(await getHabitLogs()).toEqual([]);
  });

  it('habits and ticks are in backups and come back on import', async () => {
    await saveHabit(habit('a'));
    await setHabitDone('a', '2026-11-29', true, 5);
    const backup = await exportBackup(100);
    localStorage.clear();
    expect(await getHabits()).toEqual([]);
    await importBackup(backup);
    expect(await getHabits()).toEqual([habit('a')]);
    expect(await getHabitLogs()).toEqual([{ habitId: 'a', date: '2026-11-29', tickedAt: 5 }]);
  });
});
