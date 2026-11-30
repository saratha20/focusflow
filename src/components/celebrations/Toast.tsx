import { useEffect } from 'react';
import styles from './Toast.module.css';

interface Props {
  message: string;
  onDone: () => void;
  /** An optional button inside the message, e.g. "Undo". Clicking it also closes the message. */
  action?: { label: string; onClick: () => void };
  /** How long it stays (default 4 seconds). */
  durationMs?: number;
}

/** A short message at the bottom of the screen that disappears by itself. */
export function Toast({ message, onDone, action, durationMs = 4000 }: Props) {
  useEffect(() => {
    const id = window.setTimeout(onDone, durationMs);
    return () => window.clearTimeout(id);
  }, [onDone, durationMs]);

  return (
    <div className={styles.toast} role="status">
      {message}
      {action && (
        <>
          {' · '}
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              action.onClick();
              onDone();
            }}
          >
            {action.label}
          </button>
        </>
      )}
    </div>
  );
}
