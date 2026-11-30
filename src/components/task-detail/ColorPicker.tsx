import { TASK_COLOR_NAMES, TASK_COLORS } from '../../logic/colors';
import type { TaskColor } from '../../types';
import form from '../common/Form.module.css';
import styles from './ColorPicker.module.css';

interface Props {
  value: TaskColor;
  onChange: (color: TaskColor) => void;
}

/**
 * 8 round sticky-note colours for a task. Works like radio buttons (arrow keys move between
 * them); screen readers hear each colour's name. The chosen dot gets a dark ring and a ✓.
 * The shades follow the theme (Pastel / Vibrant) through data-task-color.
 */
export function ColorPicker({ value, onChange }: Props) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={form.label}>Card colour</legend>
      <div className={styles.swatches}>
        {TASK_COLORS.map((color) => (
          <label
            key={color}
            className={styles.swatch}
            data-task-color={color}
            style={{ background: 'var(--task-bg)' }}
            title={TASK_COLOR_NAMES[color]}
          >
            <input
              type="radio"
              name="card-colour"
              className={styles.radio}
              checked={value === color}
              onChange={() => onChange(color)}
              aria-label={TASK_COLOR_NAMES[color]}
            />
            <span
              className={styles.dot}
              style={{ background: 'var(--task-label)' }}
              aria-hidden="true"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
