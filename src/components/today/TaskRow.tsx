// One slim row on the Today board, "List" view (owner's Board layout update). In order:
// priority badge · title · due / overdue · sub-tasks "2/4" · rolled over · tag · ✏️ · ⠿.
// No "Official" / "Personal" label: the board already shows one category at a time.
import { PriorityBadge } from '../common/PriorityBadge';
import { DragHandle } from './DragHandle';
import { EditTaskButton } from './EditTaskButton';
import { OverdueBadge } from './OverdueBadge';
import { SelectTaskButton } from './SelectTaskButton';
import type { TaskViewProps } from './TaskCard';
import { TaskTag } from './TaskTag';
import bits from './TaskBits.module.css';
import styles from './TaskRow.module.css';

export function TaskRow(props: TaskViewProps) {
  const { task, status, selectState, onSelect, onEdit } = props;
  const { cardRef, cardListeners, handleRef, handleAttributes, dragStyle, isDragging } = props;
  const { dueLabel, overdue, rolledLabel, subDone, subTotal } = status;
  const classes = [
    styles.row,
    overdue ? styles.overdue : '',
    isDragging ? styles.dragging : '',
    selectState === 'running' ? styles.running : selectState ? styles.selected : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      ref={cardRef}
      className={classes}
      style={dragStyle}
      data-task-color={task.color} // a slim sticky note in the task's colour (global.css)
      {...cardListeners}
    >
      <PriorityBadge priority={task.priority} />
      <SelectTaskButton
        title={task.title}
        selected={selectState !== null}
        onSelect={onSelect}
        className={styles.title}
      >
        {task.title}
      </SelectTaskButton>
      <span className={styles.info}>
        {dueLabel && <span className={styles.due}>{dueLabel}</span>}
        {overdue && <OverdueBadge />}
        {subTotal > 0 && (
          <span className={styles.subs} aria-label={`${subDone} of ${subTotal} sub-tasks done`}>
            {subDone}/{subTotal}
          </span>
        )}
        {rolledLabel && <span className={bits.rolled}>{rolledLabel}</span>}
        <TaskTag state={selectState} />
      </span>
      <span className={styles.tools}>
        <EditTaskButton title={task.title} onClick={onEdit} />
        <DragHandle title={task.title} handleRef={handleRef} handleAttributes={handleAttributes} />
      </span>
    </li>
  );
}
