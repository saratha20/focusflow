// One coloured card on the Today board, "Cards" view (looks like the mockup).
// Clicking the card selects it for the timer bar; ✏️ opens Task details.
import type { CSSProperties, HTMLAttributes, Ref } from 'react';
import type { CardStatus } from '../../logic/board';
import type { SubTask, Task } from '../../types';
import { PriorityBadge } from '../common/PriorityBadge';
import { DragHandle } from './DragHandle';
import { EditTaskButton } from './EditTaskButton';
import { OverdueBadge } from './OverdueBadge';
import { SelectTaskButton } from './SelectTaskButton';
import { TaskTag, type SelectState } from './TaskTag';
import bits from './TaskBits.module.css';
import styles from './TaskCard.module.css';

/** What both views (card and row) receive. */
export interface TaskViewProps {
  task: Task;
  status: CardStatus;
  /** Sub-tasks planned for today when the main task is planned for another day. */
  subTasksForDay: SubTask[];
  /** Is this the picked / timed task? (ring + text tag) */
  selectState: SelectState;
  onSelect: () => void;
  onEdit: () => void;
  // --- Drag-and-drop (filled in by SortableTaskCard) ---
  /** The whole card (drag it with a mouse, or press-and-hold on a phone). */
  cardRef?: (node: HTMLElement | null) => void;
  cardListeners?: HTMLAttributes<HTMLElement>;
  /** The small ⠿ handle (keyboard users drag with it). */
  handleRef?: Ref<HTMLButtonElement>;
  handleAttributes?: HTMLAttributes<HTMLButtonElement>;
  dragStyle?: CSSProperties;
  isDragging?: boolean;
}

export function TaskCard(props: TaskViewProps) {
  const { task, status, subTasksForDay, selectState, onSelect, onEdit } = props;
  const { cardRef, cardListeners, handleRef, handleAttributes, dragStyle, isDragging } = props;
  const { dueLabel, overdue, rolledLabel, subDone, subTotal } = status;
  const percent = subTotal ? Math.round((100 * subDone) / subTotal) : 0;
  const classes = [
    styles.card,
    overdue ? styles.overdue : '',
    isDragging ? styles.dragging : '',
    selectState === 'running' ? styles.running : selectState ? styles.selected : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      ref={cardRef}
      className={classes}
      style={{ ...dragStyle, background: task.color.bg }}
      {...cardListeners}
    >
      <div className={styles.top}>
        <div className={styles.label} style={{ background: task.color.label }} aria-hidden="true" />
        <span className={styles.priority}>
          <PriorityBadge priority={task.priority} />
        </span>
        <EditTaskButton title={task.title} onClick={onEdit} />
        <DragHandle title={task.title} handleRef={handleRef} handleAttributes={handleAttributes} />
      </div>

      <h3 className={styles.title}>
        <SelectTaskButton title={task.title} selected={selectState !== null} onSelect={onSelect}>
          {task.title}
        </SelectTaskButton>
      </h3>

      {subTasksForDay.length > 0 && (
        <p className={styles.subToday}>📌 Today: {subTasksForDay.map((s) => s.title).join(', ')}</p>
      )}

      {subTotal > 0 && (
        <div className={styles.progress}>
          <div
            className={styles.track}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={subTotal}
            aria-valuenow={subDone}
            aria-label={`${subDone} of ${subTotal} sub-tasks done`}
          >
            <div
              className={styles.fill}
              style={{ width: `${percent}%`, background: task.color.label }}
            />
          </div>
          <span className={styles.subText}>
            {subDone} / {subTotal} sub-tasks
          </span>
        </div>
      )}

      <div className={styles.footer}>
        {dueLabel && <span className={styles.due}>{dueLabel}</span>}
        {rolledLabel && <span className={bits.rolled}>{rolledLabel}</span>}
        {overdue && <OverdueBadge />}
        <span className={styles.tag}>
          <TaskTag state={selectState} />
        </span>
      </div>
    </article>
  );
}
