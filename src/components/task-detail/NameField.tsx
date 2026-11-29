import { MAX_TITLE_LENGTH } from '../../logic/tasks';
import form from '../common/Form.module.css';

/** The "Name" box in Task details. */
export function NameField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className={form.field}>
      <label htmlFor="edit-title" className={form.label}>
        Name
      </label>
      <input
        id="edit-title"
        className={form.input}
        value={value}
        maxLength={MAX_TITLE_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
    </div>
  );
}
