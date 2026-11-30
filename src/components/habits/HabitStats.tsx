import { allTimeStats, bestStreak, currentStreak, habitLabel } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit } from '../../types';
import styles from './HabitStats.module.css';

interface Props {
  /** Show only this habit (the calendar popup); otherwise every habit. */
  only?: Habit;
}

/**
 * One card per habit, in the habit's colour: days done since it was added (all time, so the
 * same in the Week and Month views), the current streak and the best streak.
 */
export function HabitStats({ only }: Props) {
  const { habits, habitLogs, today } = useHabits();
  const list = only ? [only] : habits;

  return (
    <ul className={styles.list}>
      {list.map((habit) => {
        const stats = allTimeStats(habit, habitLogs, today);
        return (
          <li key={habit.id} className={styles.item} data-habit-color={habit.color}>
            {!only && <span className={styles.name}>{habitLabel(habit)}</span>}
            <dl className={styles.numbers}>
              <div>
                <dt>Done</dt>
                <dd>
                  {stats.done} / {stats.total} {stats.total === 1 ? 'day' : 'days'}
                </dd>
              </div>
              <div>
                <dt>Streak now</dt>
                <dd>🔥 {currentStreak(habit, habitLogs, today)}</dd>
              </div>
              <div>
                <dt>Best streak</dt>
                <dd>🏆 {bestStreak(habit, habitLogs, today)}</dd>
              </div>
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
