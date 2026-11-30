import { formatDayForReader } from '../../logic/dates';
import type { DayState } from '../../logic/habits';
import type { HabitColor, LocalDate } from '../../types';
import styles from './DayCheck.module.css';

const MARKS: Record<DayState, string> = {
  done: '✓',
  missed: '✗',
  open: '',
  future: '',
  before: '–',
};

interface Props {
  habitName: string;
  /** The habit's own colour (used for done squares). */
  color: HabitColor;
  day: LocalDate;
  state: DayState;
  isToday: boolean;
  onToggle: () => void;
  /** Extra visible text, e.g. the day number in the calendar. */
  children?: string;
}

/**
 * One day you can tick or untick (week grid and habit calendar).
 * ✓ in the habit's colour = done, red ✗ = missed, empty = today not ticked yet.
 * Future days, and days before the habit existed, can't be clicked.
 */
export function DayCheck({ habitName, color, day, state, isToday, onToggle, children }: Props) {
  const locked = state === 'future' || state === 'before';
  const why =
    state === 'future'
      ? 'Future days can’t be ticked yet'
      : state === 'before'
        ? 'Before this habit was added'
        : undefined;
  return (
    <button
      type="button"
      className={styles.cell}
      data-state={state}
      data-habit-color={color}
      data-today={isToday || undefined}
      aria-pressed={locked ? undefined : state === 'done'}
      aria-label={`${habitName}, ${formatDayForReader(day)}${isToday ? ' (today)' : ''}${
        state === 'missed' ? ' — missed' : ''
      }${why ? ` — ${why}` : ''}`}
      title={why}
      disabled={locked}
      onClick={onToggle}
    >
      {children && <span className={styles.number}>{children}</span>}
      <span className={styles.mark} aria-hidden="true">
        {MARKS[state]}
      </span>
    </button>
  );
}
