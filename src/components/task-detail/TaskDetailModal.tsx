// "Task details" popup, opened by clicking a card on the Today board or a task in the Task Pool.
// Change name, category, dates, colour, notes and sub-tasks; tick sub-tasks; delete the task.
import { useRef, useState, type FormEvent } from 'react';
import { deleteConfirmMessage, MAX_NOTES_LENGTH, MAX_TITLE_LENGTH } from '../../logic/tasks';
import { useAppData } from '../../state/useAppData';
import { useTasks } from '../../state/useTasks';
import { useTimerFlow } from '../../state/useTimerFlow';
import type { Task } from '../../types';
import { Button } from '../common/Button';
import { CategoryToggle } from '../common/CategoryToggle';
import { PriorityPicker } from '../common/PriorityPicker';
import { Modal } from '../common/Modal';
import { AllSubTasksDoneDialog } from '../celebrations/AllSubTasksDoneDialog';
import form from '../common/Form.module.css';
import { ColorPicker } from './ColorPicker';
import { ConfirmDelete } from './ConfirmDelete';
import { SubTasksField } from './SubTasksField';
import { TaskDateFields } from './TaskDateFields';
import styles from './TaskDetailModal.module.css';
import { useSubTaskTicks } from './useSubTaskTicks';
import { useTaskForm } from './useTaskForm';

interface Props {
  task: Task;
  onClose: () => void;
}

export function TaskDetailModal({ task, onClose }: Props) {
  const { updateTask, deleteTask } = useTasks();
  const { today } = useAppData();
  const { completeWithCelebration } = useTimerFlow();
  const { tick, askComplete, closeAskComplete } = useSubTaskTicks(task);
  const { values, set, edits, problem, trySave } = useTaskForm(task);
  const { title, category, priority, plannedDate, deadline, color, notes, subTasks } = values;
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);

  const message = problem ?? saveError;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!trySave()) return;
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

  if (askComplete) {
    return (
      <AllSubTasksDoneDialog
        taskTitle={task.title}
        onYes={() => {
          onClose();
          void completeWithCelebration(task.id);
        }}
        onNo={closeAskComplete}
      />
    );
  }

  if (confirmingDelete) {
    return (
      <Modal title="Delete task?" onClose={onClose}>
        <ConfirmDelete
          message={deleteConfirmMessage(task)}
          busy={busy}
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
        />
      </Modal>
    );
  }

  return (
    <Modal title="Task details" onClose={onClose}>
      <form className={styles.form} onSubmit={save} noValidate>
        <div className={styles.colorBar} style={{ background: color.label }} aria-hidden="true" />
        <div className={form.field}>
          <label htmlFor="edit-title" className={form.label}>
            Name
          </label>
          <input
            id="edit-title"
            className={form.input}
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(e) => set.setTitle(e.target.value)}
            autoComplete="off"
          />
        </div>
        <CategoryToggle value={category} onChange={set.setCategory} />
        <PriorityPicker value={priority} onChange={set.setPriority} />
        <TaskDateFields
          plannedDate={plannedDate}
          deadline={deadline}
          today={today}
          originalPlannedDate={task.originalPlannedDate}
          onPlannedDateChange={set.setPlannedDate}
          onDeadlineChange={set.setDeadline}
        />
        <SubTasksField
          taskId={task.id}
          subTasks={subTasks}
          parentDeadline={deadline || null}
          onChange={set.setSubTasks}
          onTick={(id, done) => void tick(id, done)}
        />
        <ColorPicker value={color} onChange={set.setColor} />
        <div className={form.field}>
          <label htmlFor="edit-notes" className={form.label}>
            Notes <span className={form.optional}>(optional)</span>
          </label>
          <textarea
            id="edit-notes"
            className={`${form.input} ${styles.notes}`}
            value={notes}
            maxLength={MAX_NOTES_LENGTH}
            rows={3}
            onChange={(e) => set.setNotes(e.target.value)}
            placeholder="Links, ideas, who to ask…"
          />
        </div>

        {message && (
          <p className={form.error} role="alert">
            {message}
          </p>
        )}

        {/* Delete sits on the left in red, away from Save, so it isn't clicked by mistake. */}
        <div className={form.actions}>
          <Button ref={deleteButtonRef} variant="danger" onClick={() => setConfirmingDelete(true)}>
            Delete task
          </Button>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={busy}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
