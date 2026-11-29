import { formatShortDate } from '../../logic/dates';
import type { Task } from '../../types';
import { Button } from '../common/Button';
import { CategoryPill } from '../common/CategoryPill';
import { PriorityFlag } from '../common/PriorityFlag';
import styles from '../common/Form.module.css';
import own from './DoneStep.module.css';

interface Props {
  task: Task;
  onAddAnother: () => void;
  onClose: () => void;
}

/** "✓ Added!" summary after the task is saved. */
export function DoneStep({ task, onAddAnother, onClose }: Props) {
  const subCount = task.subTasks.length;
  return (
    <div className={styles.step}>
      <div className={own.tick} aria-hidden="true">
        ✓
      </div>
      <h3 className={own.title} role="status">
        Added “{task.title}” to your pool
      </h3>
      <div className={own.details}>
        <CategoryPill category={task.category} />
        <PriorityFlag priority={task.priority} />
        <span>
          {task.plannedDate ? `Planned ${formatShortDate(task.plannedDate)}` : 'Not scheduled yet'}
        </span>
        {task.deadline && <span>Due {formatShortDate(task.deadline)}</span>}
        {subCount > 0 && (
          <span>
            {subCount} sub-task{subCount === 1 ? '' : 's'}
          </span>
        )}
      </div>
      <div className={styles.actions}>
        <span />
        <Button onClick={onClose}>Done</Button>
        <Button variant="primary" onClick={onAddAnother}>
          Add another task
        </Button>
      </div>
    </div>
  );
}
