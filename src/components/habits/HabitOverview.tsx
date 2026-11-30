import { useState } from 'react';
import {
  addDays,
  addMonths,
  formatMonthYear,
  formatWeekRange,
  monthDays,
  weekDays,
} from '../../logic/dates';
import { overallStats } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit } from '../../types';
import { PeriodNav } from './PeriodNav';
import { WeekGrid } from './WeekGrid';
import { MonthGrid } from './MonthGrid';
import { HabitStats } from './HabitStats';
import { HabitCalendar } from './HabitCalendar';
import styles from './HabitOverview.module.css';

type View = 'week' | 'month';

/** Week / Month overview with ‹ › arrows, the overall score, the grid and each habit's stats. */
export function HabitOverview() {
  const { habits, habitLogs, today } = useHabits();
  const [view, setView] = useState<View>('week');
  const [anchor, setAnchor] = useState(today); // any day inside the period being shown
  const [calendarHabit, setCalendarHabit] = useState<Habit | null>(null);

  const days = view === 'week' ? weekDays(anchor) : monthDays(anchor);
  const from = days[0]!;
  const to = days[days.length - 1]!;
  const isCurrent = from <= today && today <= to;
  const score = overallStats(habits, habitLogs, from, to, today);
  const when = isCurrent
    ? `this ${view}`
    : view === 'week'
      ? 'that week'
      : `in ${formatMonthYear(from)}`;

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

      <p className={styles.score} role="status">
        {score.percent === null
          ? 'Nothing to count yet for this period.'
          : `You completed ${score.percent}% of your habits ${when} (${score.done} of ${score.total}).`}
      </p>

      {view === 'week' ? (
        <WeekGrid days={days} />
      ) : (
        <MonthGrid days={days} onOpenCalendar={setCalendarHabit} />
      )}

      <HabitStats from={from} to={to} />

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
