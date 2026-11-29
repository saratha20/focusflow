import { CARD_COLOR_NAMES, CARD_PALETTE, sameColor } from '../../logic/colors';
import type { CardColor } from '../../types';
import form from '../common/Form.module.css';
import styles from './ColorPicker.module.css';

interface Props {
  value: CardColor;
  onChange: (color: CardColor) => void;
}

/** Row of colour swatches for a task card. Works like radio buttons (arrow keys move between them). */
export function ColorPicker({ value, onChange }: Props) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={form.label}>Card colour</legend>
      <div className={styles.swatches}>
        {CARD_PALETTE.map((color, i) => (
          <label key={color.bg} className={styles.swatch} style={{ background: color.bg }}>
            <input
              type="radio"
              name="card-colour"
              className={styles.radio}
              checked={sameColor(color, value)}
              onChange={() => onChange(color)}
              aria-label={CARD_COLOR_NAMES[i]}
            />
            <span className={styles.dot} style={{ background: color.label }} aria-hidden="true" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
