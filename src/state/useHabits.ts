// Habit actions used by the Habits tab. Works out the new data with src/logic/habits.ts,
// saves it through the app data (which calls storage.ts), and plays the habit sounds.
import { useCallback, useMemo } from 'react';
import { fireConfetti } from '../components/celebrations/confetti';
import { nowMs } from '../logic/dates';
import {
  allHabitsDone,
  createHabit,
  isHabitDone,
  sortHabits,
  withHabitDone,
  type HabitDraft,
} from '../logic/habits';
import type { Id, LocalDate } from '../types';
import { useAppData } from './useAppData';
import { useNotice } from './useNotice';
import { useSound } from './useSound';

export function useHabits() {
  const { habits, habitLogs, today, user, putHabit, removeHabit, setHabitDone } = useAppData();
  const play = useSound();
  const showNotice = useNotice();
  const sorted = useMemo(() => sortHabits(habits), [habits]);

  const addHabit = useCallback(
    (draft: HabitDraft) => putHabit(createHabit(draft, { now: nowMs(), existing: habits })),
    [habits, putHabit],
  );

  /** Changes a habit's name, emoji and colour (its history stays). */
  const updateHabit = useCallback(
    async (id: Id, draft: HabitDraft) => {
      const habit = habits.find((h) => h.id === id);
      if (!habit) return;
      await putHabit({
        ...habit,
        name: draft.name.trim(),
        emoji: draft.emoji?.trim() || null,
        color: draft.color ?? habit.color,
      });
    },
    [habits, putHabit],
  );

  /**
   * Ticks a day if it isn't ticked, otherwise unticks it. Ticking plays a soft chime;
   * ticking the LAST of today's habits plays a bigger chime with a little confetti.
   */
  const toggleDay = useCallback(
    async (habitId: Id, day: LocalDate) => {
      const done = !isHabitDone(habitLogs, habitId, day);
      await setHabitDone(habitId, day, done);
      if (!done) return;
      const after = withHabitDone(habitLogs, habitId, day, true, 0);
      if (day === today && allHabitsDone(habits, after, today)) {
        play('bigChime');
        fireConfetti();
        const name = user?.name ? `, ${user.name}` : '';
        showNotice({ message: `🎉 All habits done for today${name}!` });
      } else {
        play('chime');
      }
    },
    [habits, habitLogs, today, user, setHabitDone, play, showNotice],
  );

  return {
    habits: sorted,
    habitLogs,
    today,
    addHabit,
    updateHabit,
    deleteHabit: removeHabit,
    toggleDay,
  };
}
