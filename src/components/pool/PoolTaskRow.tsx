import { useState, type FormEvent } from 'react';
import { formatShortDate, todayLocal } from '../../logic/dates';
import type { LocalDate, Task } from '../../types';
import { Button } from '../common/Button';
import { CategoryPill } from '../common/CategoryPill';
import { PriorityBadge } from '../common/PriorityBadge';
import styles from './PoolTaskRow.module.css';

interface Props {
  task: Task;
  onSchedule: (plannedDate: LocalDate) => void;
  onEdit: () => void;
}

/**
 * One task in the Task Pool panel. Clicking it opens the task details popup.
 * Unscheduled tasks also get a "Schedule" button.
 */
export function PoolTaskRow({ task, onSchedule, onEdit }: Props) {
  const [picking, setPicking] = useState(false);
  const [date, setDate] = useState<LocalDate>(todayLocal());
  const subCount = task.subTasks.length;
  const subDone = task.subTasks.filter((s) => s.done).length;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!date) return;
    onSchedule(date);
    setPicking(false);
  }

  return (
    <li
      className={styles.row}
      style={{ background: task.color.bg }}
      onClick={(e) => {
        // Clicks on the Schedule button or date picker shouldn't open the edit popup.
        if (!(e.target as HTMLElement).closest('button, input, form')) onEdit();
      }}
    >
      <div className={styles.label} style={{ background: task.color.label }} aria-hidden="true" />
      {/* A real button, so keyboard and screen-reader users can open the edit popup too. */}
      <button
        type="button"
        className={styles.title}
        onClick={onEdit}
        aria-label={`Open ${task.title}`}
      >
        {task.title}
      </button>
      <div className={styles.meta}>
        <CategoryPill category={task.category} />
        <PriorityBadge priority={task.priority} />
        {task.plannedDate && <span>Planned {formatShortDate(task.plannedDate)}</span>}
        {task.deadline && <span>Due {formatShortDate(task.deadline)}</span>}
        {subCount > 0 && (
          <span>
            {subDone} / {subCount} sub-tasks
          </span>
        )}
      </div>

      {!task.plannedDate && !picking && (
        <Button className={styles.schedule} onClick={() => setPicking(true)}>
          Schedule
        </Button>
      )}
      {picking && (
        <form className={styles.picker} onSubmit={submit}>
          <label className={styles.srOnly} htmlFor={`schedule-${task.id}`}>
            Planned date for {task.title}
          </label>
          <input
            id={`schedule-${task.id}`}
            type="date"
            className={styles.date}
            value={date}
            max={task.deadline ?? undefined}
            onChange={(e) => setDate(e.target.value)}
          />
          <Button variant="ghost" onClick={() => setPicking(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!date}>
            Save
          </Button>
        </form>
      )}
    </li>
  );
}
