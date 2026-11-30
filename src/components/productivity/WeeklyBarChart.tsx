import { formatShortDate, formatWeekRange, formatWeekdayShort } from '../../logic/dates';
import { chartMaxHours, formatHours, type DayTotal } from '../../logic/productivity';
import { formatDuration } from '../../logic/timer';
import type { LocalDate } from '../../types';
import styles from './WeeklyBarChart.module.css';

interface Props {
  /** Monday to Sunday of the week that holds the selected day. */
  totals: DayTotal[];
  selected: LocalDate;
  today: LocalDate;
  /** Clicking a bar shows that day above. */
  onSelect: (day: LocalDate) => void;
}

/** Focused hours per day for one week: Official (purple) stacked under Personal (teal). */
export function WeeklyBarChart({ totals, selected, today, onSelect }: Props) {
  const maxHours = chartMaxHours(totals);
  const weekMs = totals.reduce((sum, t) => sum + t.totalMs, 0);
  const pct = (ms: number) => `${(ms / (maxHours * 3_600_000)) * 100}%`;

  return (
    <section className={styles.card} aria-labelledby="week-title">
      <div className={styles.top}>
        <h2 id="week-title" className={styles.title}>
          Weekly focus
        </h2>
        <p className={styles.range}>
          {formatWeekRange(totals[0]!.day, today)} · {weekMs > 0 ? formatDuration(weekMs) : '0 min'}{' '}
          focused
        </p>
      </div>

      <div className={styles.chart}>
        <span className={styles.scale} aria-hidden="true">
          {maxHours} h
        </span>
        {totals.map((t) => {
          const future = t.day > today;
          const label = `${formatWeekdayShort(t.day)} ${formatShortDate(t.day)}: ${
            t.totalMs > 0 ? formatDuration(t.totalMs) : 'no focus time'
          }`;
          return (
            <button
              key={t.day}
              type="button"
              className={styles.day}
              aria-label={label}
              aria-pressed={t.day === selected}
              disabled={future}
              onClick={() => onSelect(t.day)}
            >
              <span className={styles.value} aria-hidden="true">
                {t.totalMs > 0 ? formatHours(t.totalMs) : ''}
              </span>
              <span className={styles.track} aria-hidden="true">
                <span
                  className={`${styles.bar} ${styles.personal}`}
                  style={{ height: pct(t.personalMs) }}
                />
                <span
                  className={`${styles.bar} ${styles.official}`}
                  style={{ height: pct(t.officialMs) }}
                />
              </span>
              <span className={styles.weekday} aria-hidden="true">
                {formatWeekdayShort(t.day)}
              </span>
            </button>
          );
        })}
      </div>

      <ul className={styles.legend} aria-label="Colour key">
        <li>
          <span className={`${styles.swatch} ${styles.official}`} aria-hidden="true" /> Official
        </li>
        <li>
          <span className={`${styles.swatch} ${styles.personal}`} aria-hidden="true" /> Personal
        </li>
      </ul>
    </section>
  );
}
