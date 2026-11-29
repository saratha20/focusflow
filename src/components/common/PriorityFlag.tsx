import { PRIORITY_NAMES } from '../../logic/priority';
import type { Priority } from '../../types';
import styles from './PriorityFlag.module.css';

/** Small flag icon + word, e.g. "⚑ High". Low shows nothing, to keep cards clean. */
export function PriorityFlag({ priority }: { priority: Priority }) {
  if (priority === 'low') return null;
  return (
    <span className={`${styles.flag} ${styles[priority]}`}>
      <FlagIcon />
      {PRIORITY_NAMES[priority]}
      <span className={styles.srOnly}> priority</span>
    </span>
  );
}

export function FlagIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M5 3a1 1 0 0 1 1 1v.6c1.9-.9 3.7-.6 5.4.1 1.8.7 3.4 1 5.6-.2a1 1 0 0 1 1.5.9v9a1 1 0 0 1-.5.9c-2.8 1.6-5 1.2-7.1.4-1.7-.7-3.2-.9-4.9.1V21a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1z" />
    </svg>
  );
}
