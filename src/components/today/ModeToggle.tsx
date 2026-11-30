import type { Category } from '../../types';
import styles from './ModeToggle.module.css';

interface Props {
  value: Category;
  onChange: (mode: Category) => void;
}

/** "Official | Personal" switch (Official first). The chosen list fills the board. */
export function ModeToggle({ value, onChange }: Props) {
  return (
    <div className={styles.toggle} role="group" aria-label="Focus mode">
      {(['official', 'personal'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={value === mode}
          className={`${styles.option} ${styles[mode]}`}
          onClick={() => onChange(mode)}
        >
          {mode === 'personal' ? 'Personal' : 'Official'}
        </button>
      ))}
    </div>
  );
}
