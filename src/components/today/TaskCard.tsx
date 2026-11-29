// One coloured card on the Today board (looks like the mockup).
import type { CSSProperties, HTMLAttributes, Ref } from 'react';
import type { CardStatus } from '../../logic/board';
import type { SubTask, Task } from '../../types';
import { PriorityBadge } from '../common/PriorityBadge';
import styles from './TaskCard.module.css';

interface Props {
  task: Task;
  status: CardStatus;
  /** Sub-tasks planned for today when the main task is planned for another day. */
  subTasksForDay: SubTask[];
  large: boolean;
  onOpen: () => void;
  /** Is the focus timer on this task (or one of its sub-tasks)? null = no. */
  timerState: 'running' | 'paused' | null;
  /** Start the timer on this task (or resume it if it's paused). */
  onStart: () => void;
  // --- Drag-and-drop (filled in by SortableTaskCard) ---
  /** The whole card (drag it with a mouse, or press-and-hold on a phone). */
  cardRef?: Ref<HTMLElement>;
  cardListeners?: HTMLAttributes<HTMLElement>;
  /** The small ⠿ handle (keyboard users drag with it: Space to pick up, arrows, Space to drop). */
  handleRef?: Ref<HTMLButtonElement>;
  handleAttributes?: HTMLAttributes<HTMLButtonElement>;
  dragStyle?: CSSProperties;
  isDragging?: boolean;
}

export function TaskCard(props: Props) {
  const { task, status, subTasksForDay, large, onOpen, timerState, onStart } = props;
  const { cardRef, cardListeners, handleRef, handleAttributes, dragStyle, isDragging } = props;
  const { dueLabel, overdue, rolledLabel, subDone, subTotal } = status;
  const percent = subTotal ? Math.round((100 * subDone) / subTotal) : 0;
  const classes = [
    styles.card,
    large ? styles.large : '',
    overdue ? styles.overdue : '',
    isDragging ? styles.dragging : '',
    timerState === 'running' ? styles.running : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      ref={cardRef}
      className={classes}
      style={{ ...dragStyle, background: task.color.bg }}
      {...cardListeners}
      onClick={(e) => {
        // Open the details popup — unless the click was on a button inside the card.
        if (!(e.target as HTMLElement).closest('button')) onOpen();
      }}
    >
      <div className={styles.top}>
        <div className={styles.label} style={{ background: task.color.label }} aria-hidden="true" />
        <span className={styles.priority}>
          <PriorityBadge priority={task.priority} />
        </span>
        <button
          ref={handleRef}
          type="button"
          className={styles.handle}
          aria-label={`Move ${task.title}`}
          {...handleAttributes}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="9" cy="5" r="1.8" />
            <circle cx="15" cy="5" r="1.8" />
            <circle cx="9" cy="12" r="1.8" />
            <circle cx="15" cy="12" r="1.8" />
            <circle cx="9" cy="19" r="1.8" />
            <circle cx="15" cy="19" r="1.8" />
          </svg>
        </button>
      </div>

      <h3 className={styles.title}>
        <button type="button" className={styles.titleButton} onClick={onOpen}>
          {task.title}
        </button>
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
        {rolledLabel && <span className={styles.rolled}>{rolledLabel}</span>}
        {overdue && (
          <span className={styles.overdueBadge}>
            <ClockIcon />
            Overdue
          </span>
        )}
        {timerState === 'running' ? (
          <span className={styles.runningTag}>Running</span>
        ) : (
          <button
            type="button"
            className={styles.start}
            onClick={onStart}
            aria-label={`${timerState === 'paused' ? 'Resume' : 'Start'} timer on ${task.title}`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4v16l13-8z" />
            </svg>
            {timerState === 'paused' ? 'Resume' : 'Start'}
          </button>
        )}
      </div>
    </article>
  );
}

/** Small clock for the Overdue badge (drawn in the text colour). */
function ClockIcon() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      aria-hidden="true"
      data-icon="clock"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
