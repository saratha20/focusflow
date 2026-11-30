// Habit actions for AppDataProvider: add / edit, delete, and tick / untick a day.
// Each one saves through storage.ts and then updates the screen.
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import * as storage from '../storage';
import { nowMs } from '../logic/dates';
import { withHabitDone } from '../logic/habits';
import type { Habit, Id, LocalDate } from '../types';
import type { Loaded } from './loadAppData';

type SetLoaded = Dispatch<SetStateAction<Loaded | null>>;

export function useHabitActions(setLoaded: SetLoaded) {
  const putHabit = useCallback(
    async (habit: Habit) => {
      await storage.saveHabit(habit);
      setLoaded((prev) =>
        prev ? { ...prev, habits: [...prev.habits.filter((h) => h.id !== habit.id), habit] } : prev,
      );
    },
    [setLoaded],
  );

  /** Deletes a habit together with its history (the user is warned first). */
  const removeHabit = useCallback(
    async (id: Id) => {
      await storage.deleteHabit(id);
      setLoaded((prev) =>
        prev
          ? {
              ...prev,
              habits: prev.habits.filter((h) => h.id !== id),
              habitLogs: prev.habitLogs.filter((l) => l.habitId !== id),
            }
          : prev,
      );
    },
    [setLoaded],
  );

  const setHabitDone = useCallback(
    async (habitId: Id, day: LocalDate, done: boolean) => {
      const now = nowMs();
      await storage.setHabitDone(habitId, day, done, now);
      setLoaded((prev) =>
        prev
          ? { ...prev, habitLogs: withHabitDone(prev.habitLogs, habitId, day, done, now) }
          : prev,
      );
    },
    [setLoaded],
  );

  return { putHabit, removeHabit, setHabitDone };
}
