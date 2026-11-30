import { HABIT_COLOR_NAMES, HABIT_COLORS } from '../../logic/habits';
import type { HabitColor } from '../../types';
import form from '../common/Form.module.css';
import styles from '../task-detail/ColorPicker.module.css';

interface Props {
  value: HabitColor;
  onChange: (color: HabitColor) => void;
}

/** Colour swatches for a habit (same look as task colours). Works like radio buttons. */
export function HabitColorPicker({ value, onChange }: Props) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={form.label}>Colour</legend>
      <div className={styles.swatches}>
        {HABIT_COLORS.map((color) => (
          <label
            key={color}
            className={styles.swatch}
            data-habit-color={color}
            style={{ background: 'var(--habit-soft)' }}
          >
            <input
              type="radio"
              name="habit-colour"
              className={styles.radio}
              checked={value === color}
              onChange={() => onChange(color)}
              aria-label={HABIT_COLOR_NAMES[color]}
            />
            <span
              className={styles.dot}
              style={{ background: 'var(--habit-strong)' }}
              aria-hidden="true"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
