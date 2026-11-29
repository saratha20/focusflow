import { daysBetween, formatShortDate } from '../../logic/dates';
import type { LocalDate } from '../../types';
import form from '../common/Form.module.css';
import styles from './TaskDetailModal.module.css';

interface Props {
  plannedDate: string; // "" = no date
  deadline: string;
  /** The first day this task was ever planned for (shown if it has been moved since). */
  originalPlannedDate: LocalDate | null;
  today: LocalDate;
  onPlannedDateChange: (value: string) => void;
  onDeadlineChange: (value: string) => void;
}

/** "Planned day" and "Last day" boxes in the edit popup. */
export function TaskDateFields(props: Props) {
  const {
    plannedDate,
    deadline,
    originalPlannedDate,
    today,
    onPlannedDateChange,
    onDeadlineChange,
  } = props;
  // A last day in the past is allowed (the task is overdue); we only point it out gently.
  const overdue = deadline !== '' && daysBetween(deadline, today) > 0;
  return (
    <div className={styles.dates}>
      <div className={form.field}>
        <label htmlFor="edit-planned" className={form.label}>
          Planned day <span className={form.optional}>(optional)</span>
        </label>
        <input
          id="edit-planned"
          type="date"
          className={form.input}
          value={plannedDate}
          onChange={(e) => onPlannedDateChange(e.target.value)}
        />
        {originalPlannedDate && originalPlannedDate !== plannedDate && (
          <span className={form.hint}>First planned: {formatShortDate(originalPlannedDate)}</span>
        )}
      </div>
      <div className={form.field}>
        <label htmlFor="edit-deadline" className={form.label}>
          Last day <span className={form.optional}>(optional)</span>
        </label>
        <input
          id="edit-deadline"
          type="date"
          className={form.input}
          value={deadline}
          min={plannedDate || undefined}
          aria-describedby={overdue ? 'edit-deadline-note' : undefined}
          onChange={(e) => onDeadlineChange(e.target.value)}
        />
        {overdue && (
          <p className={form.note} id="edit-deadline-note">
            This task is overdue. Change the last day?
          </p>
        )}
      </div>
    </div>
  );
}
