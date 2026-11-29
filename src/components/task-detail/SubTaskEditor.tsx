import { formatShortDate } from '../../logic/dates';
import { MAX_TITLE_LENGTH, type SubTaskEdit } from '../../logic/tasks';
import type { LocalDate } from '../../types';
import { Button } from '../common/Button';
import form from '../common/Form.module.css';
import styles from './SubTaskEditor.module.css';

/** A sub-task row in the editor. `key` keeps React's list stable while rows move around. */
export interface EditableSubTask extends SubTaskEdit {
  key: string;
  done: boolean;
}

interface Props {
  subTasks: EditableSubTask[];
  parentDeadline: LocalDate | null;
  onChange: (subTasks: EditableSubTask[]) => void;
  /** Ticking a saved sub-task saves it straight away (no "Save changes" needed). */
  onTick: (subTaskId: string, done: boolean) => void;
  /** Start the focus timer on one saved sub-task. */
  onStart: (subTaskId: string) => void;
  /** The sub-task the timer is running on right now (its ▶ button is hidden). */
  runningSubTaskId: string | null;
}

/** Checklist of sub-tasks: tick, edit, add, remove and reorder (inside the task popup). */
export function SubTaskEditor(props: Props) {
  const { subTasks, parentDeadline, onChange, onTick, onStart, runningSubTaskId } = props;
  const change = (index: number, changes: Partial<EditableSubTask>) =>
    onChange(subTasks.map((s, i) => (i === index ? { ...s, ...changes } : s)));

  function move(index: number, by: -1 | 1) {
    const next = [...subTasks];
    const [row] = next.splice(index, 1);
    next.splice(index + by, 0, row!);
    onChange(next);
  }

  function add() {
    const key = `new-${crypto.randomUUID()}`;
    onChange([...subTasks, { key, title: '', plannedDate: null, deadline: null, done: false }]);
    // Put the cursor in the new row's name box once it has appeared.
    requestAnimationFrame(() => document.getElementById(`sub-${key}-title`)?.focus());
  }

  return (
    <div className={styles.editor}>
      {subTasks.length === 0 && <p className={form.hint}>No sub-tasks.</p>}
      {subTasks.map((sub, i) => {
        const n = i + 1;
        const id = `sub-${sub.key}`;
        return (
          <fieldset key={sub.key} className={styles.row}>
            <legend className={styles.legend}>
              Sub-task {n} {sub.done && <span className={styles.done}>✓ Done</span>}
            </legend>
            <div className={styles.titleLine}>
              {/* New rows can be ticked once the task is saved (they don't exist yet). */}
              <input
                type="checkbox"
                className={styles.check}
                checked={sub.done}
                disabled={!sub.id}
                title={sub.id ? undefined : 'Save first to tick this sub-task'}
                aria-label={`Sub-task ${n} done`}
                onChange={(e) => {
                  change(i, { done: e.target.checked });
                  onTick(sub.id!, e.target.checked);
                }}
              />
              <label htmlFor={`${id}-title`} className={styles.srOnly}>
                Sub-task {n} name
              </label>
              <input
                id={`${id}-title`}
                className={sub.done ? `${form.input} ${styles.doneTitle}` : form.input}
                value={sub.title}
                maxLength={MAX_TITLE_LENGTH}
                placeholder="Sub-task name"
                onChange={(e) => change(i, { title: e.target.value })}
              />
              <div className={styles.tools}>
                {sub.id && !sub.done && (
                  <button
                    type="button"
                    className={`${styles.tool} ${styles.startTool}`}
                    aria-label={
                      sub.id === runningSubTaskId
                        ? `Timer running on sub-task ${n}`
                        : `Start timer on sub-task ${n}`
                    }
                    title={sub.id === runningSubTaskId ? 'Timer running' : 'Start timer'}
                    disabled={sub.id === runningSubTaskId}
                    onClick={() => onStart(sub.id!)}
                  >
                    {sub.id === runningSubTaskId ? '⏱' : '▶'}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.tool}
                  aria-label={`Move sub-task ${n} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.tool}
                  aria-label={`Move sub-task ${n} down`}
                  disabled={i === subTasks.length - 1}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={styles.tool}
                  aria-label={`Remove sub-task ${n}`}
                  onClick={() => onChange(subTasks.filter((_, j) => j !== i))}
                >
                  ✕
                </button>
              </div>
            </div>
            <div className={styles.dates}>
              <div className={form.field}>
                <label htmlFor={`${id}-planned`} className={styles.small}>
                  <span className={styles.srOnly}>Sub-task {n} </span>
                  When? (optional)
                </label>
                <input
                  id={`${id}-planned`}
                  type="date"
                  className={form.input}
                  value={sub.plannedDate ?? ''}
                  onChange={(e) => change(i, { plannedDate: e.target.value || null })}
                />
              </div>
              <div className={form.field}>
                <label htmlFor={`${id}-deadline`} className={styles.small}>
                  <span className={styles.srOnly}>Sub-task {n} </span>
                  Last day (optional)
                </label>
                <input
                  id={`${id}-deadline`}
                  type="date"
                  className={form.input}
                  value={sub.deadline ?? ''}
                  max={parentDeadline ?? undefined}
                  onChange={(e) => change(i, { deadline: e.target.value || null })}
                />
              </div>
            </div>
          </fieldset>
        );
      })}
      <Button onClick={add}>+ Add sub-task</Button>
      {parentDeadline && (
        <p className={form.hint}>
          Sub-tasks must be finished by the main task's last day ({formatShortDate(parentDeadline)}
          ).
        </p>
      )}
    </div>
  );
}
