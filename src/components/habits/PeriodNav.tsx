import styles from './PeriodNav.module.css';

interface Props {
  /** e.g. "30 Nov – 6 Dec" or "November 2026". */
  label: string;
  unit: 'week' | 'month';
  onPrevious: () => void;
  /** null = we're already at the current week/month (future ones have nothing to tick). */
  onNext: (() => void) | null;
  /** Jump back to the current week/month; null when already there. */
  onToday: (() => void) | null;
}

/** "‹ 30 Nov – 6 Dec ›" arrows for the habit overview and the habit calendar. */
export function PeriodNav({ label, unit, onPrevious, onNext, onToday }: Props) {
  return (
    <div className={styles.nav}>
      <button
        type="button"
        className={styles.arrow}
        aria-label={`Previous ${unit}`}
        onClick={onPrevious}
      >
        ‹
      </button>
      <span className={styles.label} aria-live="polite">
        {label}
      </span>
      <button
        type="button"
        className={styles.arrow}
        aria-label={`Next ${unit}`}
        onClick={onNext ?? undefined}
        disabled={!onNext}
      >
        ›
      </button>
      {onToday && (
        <button type="button" className={styles.today} onClick={onToday}>
          This {unit}
        </button>
      )}
    </div>
  );
}
