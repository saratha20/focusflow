import { MAX_NOTES_LENGTH } from '../../logic/tasks';
import form from '../common/Form.module.css';
import styles from './TaskDetailModal.module.css';

/** The "Notes" box in Task details. */
export function NotesField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className={form.field}>
      <label htmlFor="edit-notes" className={form.label}>
        Notes <span className={form.optional}>(optional)</span>
      </label>
      <textarea
        id="edit-notes"
        className={`${form.input} ${styles.notes}`}
        value={value}
        maxLength={MAX_NOTES_LENGTH}
        rows={3}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Links, ideas, who to ask…"
      />
    </div>
  );
}
