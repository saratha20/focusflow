import { useState } from 'react';
import {
  addDays,
  addMonths,
  formatMonthYear,
  formatWeekRange,
  monthDays,
  weekDays,
} from '../../logic/dates';
import { useHabits } from '../../state/useHabits';
import type { Habit } from '../../types';
import { PeriodNav } from './PeriodNav';
import { WeekGrid } from './WeekGrid';
import { MonthGrid } from './MonthGrid';
import { HabitStats } from './HabitStats';
import { HabitCalendar } from './HabitCalendar';
import styles from './HabitOverview.module.css';

type View = 'week' | 'month';

/** Week / Month overview with ‹ › arrows, the grid, and each habit's all-time stats. */
export function HabitOverview() {
  const { today } = useHabits();
  const [view, setView] = useState<View>('week');
  const [anchor, setAnchor] = useState(today); // any day inside the period being shown
  const [calendarHabit, setCalendarHabit] = useState<Habit | null>(null);

  const days = view === 'week' ? weekDays(anchor) : monthDays(anchor);
  const from = days[0]!;
  const to = days[days.length - 1]!;
  const isCurrent = from <= today && today <= to;

  const step = (direction: -1 | 1) =>
    setAnchor(view === 'week' ? addDays(from, 7 * direction) : addMonths(from, direction));

  return (
    <section className={styles.card} aria-labelledby="habit-overview-title">
      <div className={styles.top}>
        <h2 id="habit-overview-title" className={styles.title}>
          Overview
        </h2>
        <div className={styles.switch} role="group" aria-label="Show week or month">
          {(['week', 'month'] as const).map((v) => (
            <button
              key={v}
              type="button"
              className={styles.option}
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {v === 'week' ? 'Week' : 'Month'}
            </button>
          ))}
        </div>
      </div>

      <PeriodNav
        label={view === 'week' ? formatWeekRange(from, today) : formatMonthYear(from)}
        unit={view}
        onPrevious={() => step(-1)}
        onNext={isCurrent ? null : () => step(1)}
        onToday={isCurrent ? null : () => setAnchor(today)}
      />

      {view === 'week' ? (
        <WeekGrid days={days} />
      ) : (
        <MonthGrid days={days} onOpenCalendar={setCalendarHabit} />
      )}

      <HabitStats />

      {calendarHabit && (
        <HabitCalendar
          habit={calendarHabit}
          startMonth={from}
          onClose={() => setCalendarHabit(null)}
        />
      )}
    </section>
  );
}
