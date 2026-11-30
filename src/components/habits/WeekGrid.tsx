import { Fragment } from 'react';
import { formatShortDate, formatWeekdayShort } from '../../logic/dates';
import { habitGrid, habitLabel } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { LocalDate } from '../../types';
import { DayCheck } from './DayCheck';
import styles from './WeekGrid.module.css';

/** Habits as rows, Monday–Sunday as columns. Today is highlighted; past days can be ticked. */
export function WeekGrid({ days }: { days: LocalDate[] }) {
  const { habits, habitLogs, today, toggleDay } = useHabits();
  const rows = habitGrid(habits, habitLogs, days, today);

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption className="visually-hidden">Habits this week</caption>
        <thead>
          <tr>
            <th scope="col" className={styles.habitHead}>
              Habit
            </th>
            {days.map((day) => (
              <th
                key={day}
                scope="col"
                className={styles.dayHead}
                data-today={day === today || undefined}
              >
                <span>{day === today ? 'Today' : formatWeekdayShort(day)}</span>
                <span className={styles.date}>{formatShortDate(day)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ habit, cells }) => (
            <Fragment key={habit.id}>
              {/* Phones: the habit's name sits on its own line above its seven days. */}
              <tr className={styles.nameRow}>
                <th colSpan={7} scope="colgroup" className={styles.phoneName}>
                  {habitLabel(habit)}
                </th>
              </tr>
              <tr>
                <th scope="row" className={styles.habit}>
                  {habitLabel(habit)}
                </th>
                {cells.map(({ day, state }) => (
                  <td key={day} className={styles.cell}>
                    <DayCheck
                      habitName={habit.name}
                      color={habit.color}
                      day={day}
                      state={state}
                      isToday={day === today}
                      onToggle={() => void toggleDay(habit.id, day)}
                    />
                  </td>
                ))}
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
