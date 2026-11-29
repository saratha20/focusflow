import { useState, type FormEvent } from 'react';
import { formatShortDate } from '../../logic/dates';
import { MAX_TITLE_LENGTH, validateSubTaskDates, type SubTaskDraft } from '../../logic/tasks';
import type { LocalDate } from '../../types';
import { Button } from '../common/Button';
import styles from '../common/Form.module.css';
import own from './SubTaskStep.module.css';

interface Props {
  taskName: string;
  parentPlanned: LocalDate | null;
  parentDeadline: LocalDate | null;
  subTasks: SubTaskDraft[];
  onChange: (subTasks: SubTaskDraft[]) => void;
  onDone: (subTasks: SubTaskDraft[]) => void;
  onBack: () => void;
}

/** Add sub-tasks one by one: name (required), when and last day (both optional). */
export function SubTaskStep(props: Props) {
  const { taskName, parentPlanned, parentDeadline, subTasks, onChange, onDone, onBack } = props;
  const [title, setTitle] = useState('');
  const [planned, setPlanned] = useState('');
  const [deadline, setDeadline] = useState('');
  /** true after a failed "Add another"/"Done": from then on the dates are checked on every change. */
  const [triedToAdd, setTriedToAdd] = useState(false);
  const draft = { title: title.trim(), plannedDate: planned || null, deadline: deadline || null };
  // Live check, so the red message disappears as soon as the dates are fixed.
  const error = triedToAdd ? validateSubTaskDates(draft, parentDeadline) : null;

  /** Checks the form; returns the list with the new sub-task added, or null if there's a problem. */
  function withCurrent(): SubTaskDraft[] | null {
    if (!draft.title) return subTasks;
    if (validateSubTaskDates(draft, parentDeadline)) {
      setTriedToAdd(true);
      return null;
    }
    return [...subTasks, draft];
  }

  function addAnother(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    const next = withCurrent();
    if (!next) return;
    onChange(next);
    setTitle('');
    setPlanned('');
    setDeadline('');
    setTriedToAdd(false);
    document.getElementById('subtask-name')?.focus();
  }

  function finish() {
    const next = withCurrent();
    if (next) onDone(next);
  }

  return (
    <form className={styles.step} onSubmit={addAnother} noValidate>
      <p className={styles.taskName}>{taskName}</p>
      <h3 className={styles.question}>Sub-task {subTasks.length + 1}</h3>

      {subTasks.length > 0 && (
        <ol className={own.list} aria-label="Sub-tasks added so far">
          {subTasks.map((sub, i) => (
            <li key={i} className={own.item}>
              <span className={own.itemTitle}>{sub.title}</span>
              <button
                type="button"
                className={own.remove}
                aria-label={`Remove ${sub.title}`}
                onClick={() => onChange(subTasks.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </li>
          ))}
        </ol>
      )}

      <div className={styles.field}>
        <label htmlFor="subtask-name" className={styles.label}>
          Sub-task name
        </label>
        <input
          id="subtask-name"
          className={styles.input}
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Collect sales data"
          autoComplete="off"
        />
      </div>
      <div className={own.dates}>
        <div className={styles.field}>
          <label htmlFor="subtask-planned" className={styles.label}>
            When? <span className={styles.optional}>(optional)</span>
          </label>
          <input
            id="subtask-planned"
            type="date"
            className={styles.input}
            value={planned}
            max={parentDeadline ?? undefined}
            onChange={(e) => setPlanned(e.target.value)}
          />
          <span className={styles.hint}>
            {parentPlanned
              ? `Empty = same as main task (${formatShortDate(parentPlanned)})`
              : 'Empty = same as main task'}
          </span>
        </div>
        <div className={styles.field}>
          <label htmlFor="subtask-deadline" className={styles.label}>
            Last day <span className={styles.optional}>(optional)</span>
          </label>
          <input
            id="subtask-deadline"
            type="date"
            className={styles.input}
            value={deadline}
            max={parentDeadline ?? undefined}
            onChange={(e) => setDeadline(e.target.value)}
          />
          {parentDeadline && (
            <span className={styles.hint}>No later than {formatShortDate(parentDeadline)}</span>
          )}
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" disabled={!title.trim()}>
          Add another
        </Button>
        <Button
          variant="primary"
          onClick={finish}
          disabled={!title.trim() && subTasks.length === 0}
        >
          Done
        </Button>
      </div>
    </form>
  );
}
