// "Task details" popup, opened by clicking a card on the Today board or a task in the Task Pool.
// Change name, category, dates, colour, notes and sub-tasks; tick sub-tasks; delete the task;
// start the timer on a sub-task (this closes the popup so the timer bar can be seen).
import { useRef, useState, type FormEvent } from 'react';
import { deleteConfirmMessage } from '../../logic/tasks';
import { useAppData } from '../../state/useAppData';
import { useNotice } from '../../state/useNotice';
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
import { NameField } from './NameField';
import { NotesField } from './NotesField';
import { SaveBeforeStartDialog } from './SaveBeforeStartDialog';
import { SubTasksField } from './SubTasksField';
import { TaskDateFields } from './TaskDateFields';
import styles from './TaskDetailModal.module.css';
import { useSubTaskStart } from './useSubTaskStart';
import { useSubTaskTicks } from './useSubTaskTicks';
import { useTaskForm } from './useTaskForm';

interface Props {
  task: Task;
  onClose: () => void;
}

export function TaskDetailModal({ task, onClose }: Props) {
  const { updateTask, deleteTask } = useTasks();
  const { today, restoreDeletedTask } = useAppData();
  const showNotice = useNotice();
  const { completeWithCelebration } = useTimerFlow();
  const { tick, askComplete, closeAskComplete } = useSubTaskTicks(task);
  const { values, set, edits, isDirty, problem, trySave } = useTaskForm(task);
  const { title, category, priority, plannedDate, deadline, color, notes, subTasks } = values;
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);

  const message = problem ?? saveError;

  /** Saves the popup's changes. Returns false (and shows why) if something is wrong. */
  async function saveEdits(): Promise<boolean> {
    if (!trySave()) return false;
    setBusy(true);
    const failed = await updateTask(task.id, edits);
    setBusy(false);
    setSaveError(failed);
    return !failed;
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (await saveEdits()) onClose();
  }

  const subTaskStart = useSubTaskStart({ taskId: task.id, isDirty, saveEdits, onClose });

  async function confirmDelete() {
    setBusy(true);
    await deleteTask(task.id);
    onClose();
    showNotice({
      message: 'Task deleted',
      action: { label: 'Undo', onClick: () => void restoreDeletedTask(task.id) },
      durationMs: 6000,
    });
  }

  function cancelDelete() {
    setConfirmingDelete(false);
    // Put the cursor back on "Delete task" once the form is showing again.
    requestAnimationFrame(() => deleteButtonRef.current?.focus());
  }

  if (subTaskStart.asking) {
    return (
      <SaveBeforeStartDialog
        busy={busy}
        onSave={() => void subTaskStart.save()}
        onDiscard={subTaskStart.discard}
        onCancel={subTaskStart.cancel}
      />
    );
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
          message={deleteConfirmMessage()}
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
        <NameField value={title} onChange={set.setTitle} />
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
          onStart={subTaskStart.start}
        />
        <ColorPicker value={color} onChange={set.setColor} />
        <NotesField value={notes} onChange={set.setNotes} />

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
