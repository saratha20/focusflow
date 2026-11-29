import styles from './HeaderButtons.module.css';

/** Header button with an inbox icon and a badge showing how many tasks are in the pool. */
export function TaskPoolButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.pool}
      onClick={onClick}
      aria-label={`Task Pool, ${count} task${count === 1 ? '' : 's'}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 12h-6l-2 3h-4l-2-3H2" />
        <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
      </svg>
      <span aria-hidden="true">Task Pool</span>
      <span className={styles.badge} aria-hidden="true">
        {count}
      </span>
    </button>
  );
}
