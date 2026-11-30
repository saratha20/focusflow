import { useId } from 'react';
import type { Category } from '../../types';
import form from './Form.module.css';
import styles from './CategoryToggle.module.css';

interface Props {
  value: Category;
  onChange: (category: Category) => void;
}

/** Two-button switch: Personal (teal) / Official (purple). */
export function CategoryToggle({ value, onChange }: Props) {
  const labelId = useId();
  return (
    <div className={form.field}>
      <span className={form.label} id={labelId}>
        Category
      </span>
      <div className={styles.segment} role="group" aria-labelledby={labelId}>
        {(['personal', 'official'] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={value === c}
            className={`${styles.option} ${styles[c]}`}
            onClick={() => onChange(c)}
          >
            {c === 'personal' ? 'Personal' : 'Official'}
          </button>
        ))}
      </div>
    </div>
  );
}
