import { formatShortDate } from '../../logic/dates';
import type { LocalDate } from '../../types';
import form from '../common/Form.module.css';
import styles from './TaskDetailModal.module.css';

interface Props {
  plannedDate: string; // "" = no date
  deadline: string;
  /** The first day this task was ever planned for (shown if it has been moved since). */
  originalPlannedDate: LocalDate | null;
  onPlannedDateChange: (value: string) => void;
  onDeadlineChange: (value: string) => void;
}

/** "Planned day" and "Last day" boxes in the edit popup. */
export function TaskDateFields(props: Props) {
  const { plannedDate, deadline, originalPlannedDate, onPlannedDateChange, onDeadlineChange } =
    props;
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
          onChange={(e) => onDeadlineChange(e.target.value)}
        />
      </div>
    </div>
  );
}
