// "Edit task" popup, opened by clicking a task in the Task Pool.
// Sprint 2 turns this into the full task detail popup (colour, notes, ticking sub-tasks).
import { useRef, useState, type FormEvent } from 'react';
import {
  deleteConfirmMessage,
  MAX_TITLE_LENGTH,
  toTaskEdits,
  validateTaskEdits,
  type TaskEdits,
} from '../../logic/tasks';
import { useTasks } from '../../state/useTasks';
import type { Category, Task } from '../../types';
import { Button } from '../common/Button';
import { CategoryToggle } from '../common/CategoryToggle';
import { Modal } from '../common/Modal';
import form from '../common/Form.module.css';
import { ConfirmDelete } from './ConfirmDelete';
import { SubTaskEditor, type EditableSubTask } from './SubTaskEditor';
import { TaskDateFields } from './TaskDateFields';
import styles from './EditTaskModal.module.css';

interface Props {
  task: Task;
  onClose: () => void;
}

export function EditTaskModal({ task, onClose }: Props) {
  const { updateTask, deleteTask } = useTasks();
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
  /** true after the first "Save changes" click: from then on, problems are shown (and cleared) live. */
  const [triedToSave, setTriedToSave] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);

  const edits: TaskEdits = {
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
  };
  // Checked on every change, so the red message disappears as soon as the dates are fixed.
  const problem = triedToSave ? validateTaskEdits(edits) : null;
  const message = problem ?? saveError;

  async function save(event: FormEvent) {
    event.preventDefault();
    setTriedToSave(true);
    if (validateTaskEdits(edits)) return;
    setBusy(true);
    const failed = await updateTask(task.id, edits);
    setBusy(false);
    if (failed) setSaveError(failed);
    else onClose();
  }

  async function confirmDelete() {
    setBusy(true);
    await deleteTask(task.id);
    onClose();
  }

  function cancelDelete() {
    setConfirmingDelete(false);
    // Put the cursor back on "Delete task" once the form is showing again.
    requestAnimationFrame(() => deleteButtonRef.current?.focus());
  }

  return (
    <Modal title={confirmingDelete ? 'Delete task?' : 'Edit task'} onClose={onClose}>
      {confirmingDelete ? (
        <ConfirmDelete
          message={deleteConfirmMessage(task)}
          busy={busy}
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
        />
      ) : (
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

          <CategoryToggle value={category} onChange={setCategory} />

          <TaskDateFields
            plannedDate={plannedDate}
            deadline={deadline}
            originalPlannedDate={task.originalPlannedDate}
            onPlannedDateChange={setPlannedDate}
            onDeadlineChange={setDeadline}
          />

          <div className={form.field}>
            <span className={form.label}>Sub-tasks</span>
            <SubTaskEditor
              subTasks={subTasks}
              parentDeadline={deadline || null}
              onChange={setSubTasks}
            />
          </div>

          {message && (
            <p className={form.error} role="alert">
              {message}
            </p>
          )}

          {/* Delete sits on the left in red, away from Save, so it isn't clicked by mistake. */}
          <div className={form.actions}>
            <Button
              ref={deleteButtonRef}
              variant="danger"
              onClick={() => setConfirmingDelete(true)}
            >
              Delete task
            </Button>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={busy}>
              Save changes
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
