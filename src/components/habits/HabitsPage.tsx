import { useState } from 'react';
import { formatLongDate } from '../../logic/dates';
import { allHabitsDone, isHabitDone } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit } from '../../types';
import { TodayHabitList } from './TodayHabitList';
import { HabitOverview } from './HabitOverview';
import { HabitForm } from './HabitForm';
import styles from './HabitsPage.module.css';

/** Which habit form is open: none, "add a new habit", or editing one habit. */
type FormState = null | 'new' | Habit;

/** The Habits tab: today's habits to tick on top, the week / month overview below. */
export function HabitsPage() {
  const { habits, habitLogs, today } = useHabits();
  const [form, setForm] = useState<FormState>(null);
  const doneToday = habits.filter((h) => isHabitDone(habitLogs, h.id, today)).length;

  return (
    <div className={styles.page}>
      <header>
        <p className={styles.date}>{formatLongDate(today)}</p>
        <h1 className={styles.heading}>Your habits</h1>
        {habits.length > 0 && (
          <p className={styles.progress}>
            {allHabitsDone(habits, habitLogs, today)
              ? `All ${habits.length} done today — lovely work! 🎉`
              : `${doneToday} of ${habits.length} done today`}
          </p>
        )}
      </header>

      <TodayHabitList onAdd={() => setForm('new')} onEdit={(habit) => setForm(habit)} />
      {habits.length > 0 && <HabitOverview />}

      {form && (
        <HabitForm
          key={form === 'new' ? 'new' : form.id}
          habit={form === 'new' ? null : form}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
