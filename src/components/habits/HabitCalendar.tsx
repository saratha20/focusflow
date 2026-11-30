import { useState } from 'react';
import {
  addMonths,
  formatMonthYear,
  fromLocalDate,
  monthDays,
  startOfMonth,
} from '../../logic/dates';
import { dayState, habitLabel } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit, LocalDate } from '../../types';
import { Modal } from '../common/Modal';
import { DayCheck } from './DayCheck';
import { HabitStats } from './HabitStats';
import { PeriodNav } from './PeriodNav';
import styles from './HabitCalendar.module.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Props {
  habit: Habit;
  /** Any day in the month to open on. */
  startMonth: LocalDate;
  onClose: () => void;
}

/** A month calendar for one habit (opened from the month view). Past days can be ticked here. */
export function HabitCalendar({ habit, startMonth, onClose }: Props) {
  const { habitLogs, today, toggleDay } = useHabits();
  const [month, setMonth] = useState(startOfMonth(startMonth));
  const days = monthDays(month);
  const isCurrent = startOfMonth(today) === month;
  // Empty squares before the 1st, so the 1st lands under the right weekday (weeks start Monday).
  const blanks = (fromLocalDate(month).getDay() + 6) % 7;

  return (
    <Modal title={habitLabel(habit)} onClose={onClose}>
      <div className={styles.body}>
        <PeriodNav
          label={formatMonthYear(month)}
          unit="month"
          onPrevious={() => setMonth(addMonths(month, -1))}
          onNext={isCurrent ? null : () => setMonth(addMonths(month, 1))}
          onToday={isCurrent ? null : () => setMonth(startOfMonth(today))}
        />
        <div className={styles.calendar}>
          {WEEKDAYS.map((name) => (
            <span key={name} className={styles.weekday} aria-hidden="true">
              {name}
            </span>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <span key={`blank-${i}`} aria-hidden="true" />
          ))}
          {days.map((day) => (
            <DayCheck
              key={day}
              habitName={habit.name}
              day={day}
              state={dayState(habit, habitLogs, day, today)}
              isToday={day === today}
              onToggle={() => void toggleDay(habit.id, day)}
            >
              {String(Number(day.slice(8)))}
            </DayCheck>
          ))}
        </div>
        <HabitStats from={days[0]!} to={days[days.length - 1]!} only={habit} />
      </div>
    </Modal>
  );
}
