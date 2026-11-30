// A small "What to time" menu on the timer bar: the whole task, or one of its unfinished
// sub-tasks. Shown only before Start (to time another sub-task: Stop, pick, Start).
// A drop-down (not a row of buttons) so the bar stays one slim line.
import { pickableSubTasks } from '../../logic/selection';
import type { Id, Task } from '../../types';
import styles from './SubTaskPicker.module.css';

interface Props {
  task: Task;
  /** The chosen sub-task, or null for the whole task. */
  chosenId: Id | null;
  onChoose: (subTaskId: Id | null) => void;
}

const WHOLE = 'whole'; // the menu value for "Whole task"

export function SubTaskPicker({ task, chosenId, onChoose }: Props) {
  const subs = pickableSubTasks(task);
  if (subs.length === 0) return null;
  return (
    <select
      className={styles.picker}
      aria-label="What to time"
      value={chosenId ?? WHOLE}
      onChange={(e) => onChoose(e.target.value === WHOLE ? null : e.target.value)}
    >
      <option value={WHOLE}>Whole task</option>
      {subs.map((s) => (
        <option key={s.id} value={s.id}>
          {s.title}
        </option>
      ))}
    </select>
  );
}
