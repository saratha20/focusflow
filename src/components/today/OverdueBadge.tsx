import styles from './TaskBits.module.css';

/** Red OUTLINE pill with a clock, so it can't be confused with the solid red HIGH badge. */
export function OverdueBadge() {
  return (
    <span className={styles.overdueBadge}>
      <svg
        width="11"
        height="11"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        aria-hidden="true"
        data-icon="clock"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      Overdue
    </span>
  );
}
