// A small row of choices on the timer bar: time the whole task, or one of its unfinished
// sub-tasks. Shown only before Start (to time another sub-task: Stop, pick, Start).
import { pickableSubTasks } from '../../logic/selection';
import type { Id, Task } from '../../types';
import styles from './SubTaskPicker.module.css';

interface Props {
  task: Task;
  /** The chosen sub-task, or null for the whole task. */
  chosenId: Id | null;
  onChoose: (subTaskId: Id | null) => void;
}

export function SubTaskPicker({ task, chosenId, onChoose }: Props) {
  const subs = pickableSubTasks(task);
  if (subs.length === 0) return null;
  const choices = [{ id: null, title: 'Whole task' }, ...subs];
  return (
    <div className={styles.picker} role="group" aria-label="What to time">
      {choices.map((c) => (
        <button
          key={c.id ?? 'whole'}
          type="button"
          className={styles.choice}
          aria-pressed={chosenId === c.id}
          onClick={() => onChoose(c.id)}
        >
          {c.title}
        </button>
      ))}
    </div>
  );
}
