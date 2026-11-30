import { formatDayForReader } from '../../logic/dates';
import type { DayState } from '../../logic/habits';
import type { LocalDate } from '../../types';
import styles from './DayCheck.module.css';

interface Props {
  habitName: string;
  day: LocalDate;
  state: DayState;
  isToday: boolean;
  onToggle: () => void;
  /** Extra visible text, e.g. the day number in the calendar. */
  children?: string;
}

/**
 * One day you can tick or untick (week grid and habit calendar).
 * ✓ = done, empty = missed. Future days, and days before the habit existed, can't be clicked.
 */
export function DayCheck({ habitName, day, state, isToday, onToggle, children }: Props) {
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
      data-today={isToday || undefined}
      aria-pressed={locked ? undefined : state === 'done'}
      aria-label={`${habitName}, ${formatDayForReader(day)}${isToday ? ' (today)' : ''}${
        why ? ` — ${why}` : ''
      }`}
      title={why}
      disabled={locked}
      onClick={onToggle}
    >
      {children && <span className={styles.number}>{children}</span>}
      <span className={styles.mark} aria-hidden="true">
        {state === 'done' ? '✓' : state === 'before' ? '–' : ''}
      </span>
    </button>
  );
}
