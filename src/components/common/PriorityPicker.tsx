import { useId } from 'react';
import { PRIORITIES, PRIORITY_NAMES } from '../../logic/priority';
import type { Priority } from '../../types';
import { FlagIcon } from './PriorityFlag';
import form from './Form.module.css';
import styles from './PriorityPicker.module.css';

interface Props {
  value: Priority;
  onChange: (priority: Priority) => void;
  /** Optional small line under the buttons, e.g. why High was pre-selected. */
  hint?: string | null;
}

/** One-click High / Medium / Low choice. */
export function PriorityPicker({ value, onChange, hint }: Props) {
  const labelId = useId();
  return (
    <div className={form.field}>
      <span className={form.label} id={labelId}>
        Priority
      </span>
      <div className={styles.segment} role="group" aria-labelledby={labelId}>
        {PRIORITIES.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={value === p}
            className={`${styles.option} ${styles[p]}`}
            onClick={() => onChange(p)}
          >
            <FlagIcon />
            {PRIORITY_NAMES[p]}
          </button>
        ))}
      </div>
      {hint && <span className={form.hint}>{hint}</span>}
    </div>
  );
}
