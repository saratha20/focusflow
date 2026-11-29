import type { Category } from '../../types';
import styles from './ModeToggle.module.css';

interface Props {
  value: Category;
  onChange: (mode: Category) => void;
}

/** "Personal mode / Official mode" switch. The chosen column becomes the big one. */
export function ModeToggle({ value, onChange }: Props) {
  return (
    <div className={styles.toggle} role="group" aria-label="Focus mode">
      {(['personal', 'official'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={value === mode}
          className={`${styles.option} ${styles[mode]}`}
          onClick={() => onChange(mode)}
        >
          {mode === 'personal' ? 'Personal mode' : 'Official mode'}
        </button>
      ))}
    </div>
  );
}
