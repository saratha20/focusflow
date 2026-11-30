import { addDays, isValidLocalDate } from '../../logic/dates';
import { dayLabel } from '../../logic/productivity';
import type { LocalDate } from '../../types';
import styles from './DayPicker.module.css';

interface Props {
  day: LocalDate;
  today: LocalDate;
  onChange: (day: LocalDate) => void;
}

/** "‹ Today ›" arrows plus a calendar box to jump to any past day (never the future). */
export function DayPicker({ day, today, onChange }: Props) {
  const isToday = day >= today;
  return (
    <div className={styles.picker}>
      <button
        type="button"
        className={styles.arrow}
        aria-label="Previous day"
        onClick={() => onChange(addDays(day, -1))}
      >
        ‹
      </button>
      <span className={styles.label} aria-live="polite">
        {dayLabel(day, today)}
      </span>
      <button
        type="button"
        className={styles.arrow}
        aria-label="Next day"
        disabled={isToday}
        onClick={() => onChange(addDays(day, 1))}
      >
        ›
      </button>
      <input
        type="date"
        className={styles.date}
        aria-label="Pick a day"
        value={day}
        max={today}
        onChange={(e) => {
          const picked = e.target.value;
          // Ignore half-typed dates and days in the future.
          if (isValidLocalDate(picked) && picked <= today) onChange(picked);
        }}
      />
      {!isToday && (
        <button type="button" className={styles.today} onClick={() => onChange(today)}>
          Back to today
        </button>
      )}
    </div>
  );
}
