// "Edit task" popup, opened by clicking a task in the Task Pool.
// Sprint 2 turns this into the full task detail popup (colour, notes, delete, ticking sub-tasks).
import { useState, type FormEvent } from 'react';
import { formatShortDate } from '../../logic/dates';
import { MAX_TITLE_LENGTH, toTaskEdits } from '../../logic/tasks';
import { useTasks } from '../../state/useTasks';
import type { Category, Task } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import form from '../common/Form.module.css';
import { SubTaskEditor, type EditableSubTask } from './SubTaskEditor';
import styles from './EditTaskModal.module.css';

interface Props {
  task: Task;
  onClose: () => void;
}

export function EditTaskModal({ task, onClose }: Props) {
  const { updateTask } = useTasks();
  const start = toTaskEdits(task);
  const [title, setTitle] = useState(start.title);
  const [category, setCategory] = useState<Category>(start.category);
  const [plannedDate, setPlannedDate] = useState(start.plannedDate ?? '');
  const [deadline, setDeadline] = useState(start.deadline ?? '');
  const [subTasks, setSubTasks] = useState<EditableSubTask[]>(() =>
    start.subTasks.map((s) => ({
      ...s,
      key: s.id!,
      done: task.subTasks.find((t) => t.id === s.id)?.done ?? false,
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const problem = await updateTask(task.id, {
      title,
      category,
      plannedDate: plannedDate || null,
      deadline: deadline || null,
      subTasks: subTasks.map(({ id, title, plannedDate, deadline }) => ({
        id,
        title,
        plannedDate,
        deadline,
      })),
    });
    setSaving(false);
    if (problem) setError(problem);
    else onClose();
  }

  const firstPlanned = task.originalPlannedDate;
  return (
    <Modal title="Edit task" onClose={onClose}>
      <form className={styles.form} onSubmit={save} noValidate>
        <div className={form.field}>
          <label htmlFor="edit-title" className={form.label}>
            Name
          </label>
          <input
            id="edit-title"
            className={form.input}
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(e) => setTitle(e.target.value)}
            autoComplete="off"
          />
        </div>

        <div className={form.field}>
          <span className={form.label} id="edit-category">
            Category
          </span>
          <div className={styles.segment} role="group" aria-labelledby="edit-category">
            {(['personal', 'official'] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                className={`${styles.option} ${styles[c]}`}
                onClick={() => setCategory(c)}
              >
                {c === 'personal' ? 'Personal' : 'Official'}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.dates}>
          <div className={form.field}>
            <label htmlFor="edit-planned" className={form.label}>
              Planned day <span className={form.optional}>(optional)</span>
            </label>
            <input
              id="edit-planned"
              type="date"
              className={form.input}
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.target.value)}
            />
            {firstPlanned && firstPlanned !== plannedDate && (
              <span className={form.hint}>First planned: {formatShortDate(firstPlanned)}</span>
            )}
          </div>
          <div className={form.field}>
            <label htmlFor="edit-deadline" className={form.label}>
              Last day <span className={form.optional}>(optional)</span>
            </label>
            <input
              id="edit-deadline"
              type="date"
              className={form.input}
              value={deadline}
              min={plannedDate || undefined}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
        </div>

        <div className={form.field}>
          <span className={form.label}>Sub-tasks</span>
          <SubTaskEditor
            subTasks={subTasks}
            parentDeadline={deadline || null}
            onChange={setSubTasks}
          />
        </div>

        {error && (
          <p className={form.error} role="alert">
            {error}
          </p>
        )}

        <div className={form.actions}>
          <span />
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={saving}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
