import { bestStreak, currentStreak, habitLabel, habitStats } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit, LocalDate } from '../../types';
import styles from './HabitStats.module.css';

interface Props {
  from: LocalDate;
  to: LocalDate;
  /** Show only this habit (the calendar popup); otherwise every habit. */
  only?: Habit;
}

/** Per habit: days done / total days and % for the period, plus current and best streak. */
export function HabitStats({ from, to, only }: Props) {
  const { habits, habitLogs, today } = useHabits();
  const list = only ? [only] : habits;

  return (
    <ul className={styles.list}>
      {list.map((habit) => {
        const stats = habitStats(habit, habitLogs, from, to, today);
        return (
          <li key={habit.id} className={styles.item}>
            {!only && <span className={styles.name}>{habitLabel(habit)}</span>}
            <dl className={styles.numbers}>
              <div>
                <dt>Done</dt>
                <dd>
                  {stats.done} / {stats.total} {stats.total === 1 ? 'day' : 'days'}
                </dd>
              </div>
              <div>
                <dt>Completion</dt>
                <dd>{stats.percent === null ? '—' : `${stats.percent}%`}</dd>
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
