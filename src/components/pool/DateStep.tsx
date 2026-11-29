import { useId, useState, type FormEvent } from 'react';
import type { LocalDate } from '../../types';
import { Button } from '../common/Button';
import styles from '../common/Form.module.css';

interface Props {
  taskName: string;
  question: string;
  hint?: string;
  initial: LocalDate | null;
  /** Quick buttons such as "Today" / "Tomorrow". */
  quickPicks: { label: string; value: LocalDate }[];
  min?: LocalDate;
  /** Label of the "no date" button, e.g. "Not sure yet". */
  skipLabel: string;
  /** Returns an error message, or null when the date is fine. */
  validate?: (value: LocalDate) => string | null;
  onNext: (value: LocalDate | null) => void;
  onBack: () => void;
}

/** Wizard step that asks for one date (planned day or last day). */
export function DateStep(props: Props) {
  const {
    taskName,
    question,
    hint,
    initial,
    quickPicks,
    min,
    skipLabel,
    validate,
    onNext,
    onBack,
  } = props;
  const inputId = useId();
  const [value, setValue] = useState<LocalDate>(initial ?? '');
  /** true after a "Next" click with a bad date: from then on the check runs on every change. */
  const [triedNext, setTriedNext] = useState(false);
  // Live check, so the red message disappears as soon as a valid date is picked.
  const error = triedNext && value ? (validate?.(value) ?? null) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!value) return;
    setTriedNext(true);
    if (!validate?.(value)) onNext(value);
  }

  const choose = (day: LocalDate) => setValue(day);

  return (
    <form className={styles.step} onSubmit={submit} noValidate>
      <p className={styles.taskName}>{taskName}</p>
      <div className={styles.field}>
        <label htmlFor={inputId} className={styles.question}>
          {question}
        </label>
        {hint && <p className={styles.hint}>{hint}</p>}
      </div>
      <div className={styles.chips}>
        {quickPicks.map((pick) => (
          <button
            key={pick.label}
            type="button"
            className={styles.chip}
            aria-pressed={value === pick.value}
            onClick={() => choose(pick.value)}
          >
            {pick.label}
          </button>
        ))}
      </div>
      <input
        id={inputId}
        type="date"
        className={styles.input}
        value={value}
        min={min}
        onChange={(e) => choose(e.target.value)}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button onClick={() => onNext(null)}>{skipLabel}</Button>
        <Button type="submit" variant="primary" disabled={!value}>
          Next
        </Button>
      </div>
    </form>
  );
}
