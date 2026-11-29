import { useEffect } from 'react';
import styles from './Toast.module.css';

/** A short message at the bottom of the screen that disappears by itself after 4 seconds. */
export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 4000);
    return () => window.clearTimeout(id);
  }, [onDone]);

  return (
    <div className={styles.toast} role="status">
      {message}
    </div>
  );
}
