import type { CSSProperties } from 'react';
import { habitGrid, habitLabel, habitStats } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit, LocalDate } from '../../types';
import styles from './MonthGrid.module.css';

interface Props {
  days: LocalDate[];
  /** Click a habit to see (and tick) its month as a calendar. */
  onOpenCalendar: (habit: Habit) => void;
}

/**
 * Compact month view: one small square per day. Filled in the habit's colour = done,
 * red with a ✗ = missed. Today stays an empty box until it's ticked (never "missed").
 */
export function MonthGrid({ days, onOpenCalendar }: Props) {
  const { habits, habitLogs, today } = useHabits();
  const rows = habitGrid(habits, habitLogs, days, today);
  // How many squares per row (the CSS puts them on two rows on phones).
  const columns = { '--days': days.length } as CSSProperties;

  return (
    <div className={styles.wrap}>
      <p className={styles.hint}>Click a habit to open its calendar and tick past days.</p>
      <div className={styles.scroll}>
        <div className={styles.grid}>
          <div className={styles.corner} aria-hidden="true" />
          <div className={`${styles.squares} ${styles.header}`} style={columns} aria-hidden="true">
            {days.map((day) => (
              <span key={day} className={styles.dayNumber} data-today={day === today || undefined}>
                {Number(day.slice(8))}
              </span>
            ))}
          </div>

          {rows.map(({ habit, cells }) => {
            const stats = habitStats(habit, habitLogs, days[0]!, days[days.length - 1]!, today);
            return (
              <div key={habit.id} className={styles.row}>
                <button
                  type="button"
                  className={styles.habit}
                  onClick={() => onOpenCalendar(habit)}
                >
                  {habitLabel(habit)}
                  <span className="visually-hidden">
                    {`: ${stats.done} of ${stats.total} days done. Open calendar`}
                  </span>
                </button>
                <div
                  className={styles.squares}
                  style={columns}
                  data-habit-color={habit.color}
                  aria-hidden="true"
                >
                  {cells.map(({ day, state }) => (
                    <span
                      key={day}
                      className={styles.square}
                      data-state={state}
                      data-today={day === today || undefined}
                    >
                      {state === 'missed' ? '✗' : null}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <ul className={styles.legend} aria-label="What the squares mean">
        <li>
          <span className={styles.square} data-state="done" data-habit-color="mint" /> Done (in the
          habit's colour)
        </li>
        <li>
          <span className={styles.square} data-state="missed">
            ✗
          </span>{' '}
          Missed
        </li>
        <li>
          <span className={styles.square} data-state="future" /> Not yet
        </li>
        <li>
          <span className={styles.square} data-state="before" /> Before it was added
        </li>
      </ul>
    </div>
  );
}
