import styles from './Logo.module.css';

/** The purple tick square + "FocusFlow" name, as in the mockup. */
export function Logo() {
  return (
    <div className={styles.logo}>
      <div className={styles.mark} aria-hidden="true">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
      <span className={styles.name}>FocusFlow</span>
    </div>
  );
}
