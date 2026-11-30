import type { HTMLAttributes, Ref } from 'react';
import styles from './TaskBits.module.css';

interface Props {
  title: string;
  handleRef?: Ref<HTMLButtonElement>;
  handleAttributes?: HTMLAttributes<HTMLButtonElement>;
}

/** The small ⠿ handle. Keyboard users drag with it: Space to pick up, arrows, Space to drop. */
export function DragHandle({ title, handleRef, handleAttributes }: Props) {
  return (
    <button
      ref={handleRef}
      type="button"
      className={`${styles.iconButton} ${styles.handle}`}
      aria-label={`Move ${title}`}
      {...handleAttributes}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="9" cy="5" r="1.8" />
        <circle cx="15" cy="5" r="1.8" />
        <circle cx="9" cy="12" r="1.8" />
        <circle cx="15" cy="12" r="1.8" />
        <circle cx="9" cy="19" r="1.8" />
        <circle cx="15" cy="19" r="1.8" />
      </svg>
    </button>
  );
}
