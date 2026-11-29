import { useId } from 'react';
import { PRIORITIES, PRIORITY_NAMES } from '../../logic/priority';
import type { Priority } from '../../types';
import { PriorityBadge } from './PriorityBadge';
import form from './Form.module.css';
import styles from './PriorityPicker.module.css';

interface Props {
  value: Priority;
  onChange: (priority: Priority) => void;
  /** Optional small line under the buttons, e.g. why High was pre-selected. */
  hint?: string | null;
}

/**
 * One-click High / Medium / Low choice. Each button shows the same badge as the cards;
 * the chosen one gets a dark ring and a ✓ (so the choice isn't shown by colour alone).
 */
export function PriorityPicker({ value, onChange, hint }: Props) {
  const labelId = useId();
  return (
    <div className={form.field}>
      <span className={form.label} id={labelId}>
        Priority
      </span>
      <div className={styles.options} role="group" aria-labelledby={labelId}>
        {PRIORITIES.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={value === p}
            aria-label={PRIORITY_NAMES[p]}
            className={styles.option}
            onClick={() => onChange(p)}
          >
            <PriorityBadge priority={p} />
            <span className={styles.check} aria-hidden="true">
              {value === p ? '✓' : ''}
            </span>
          </button>
        ))}
      </div>
      {hint && <span className={form.hint}>{hint}</span>}
    </div>
  );
}
