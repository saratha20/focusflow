import { useId } from 'react';
import { HABIT_EMOJIS } from '../../logic/habits';
import form from '../common/Form.module.css';
import styles from './EmojiChoice.module.css';

interface Props {
  value: string | null;
  onChange: (emoji: string | null) => void;
}

/** Optional emoji for a habit: pick one of the suggestions, type your own, or none. */
export function EmojiChoice({ value, onChange }: Props) {
  const labelId = useId();
  const ownId = useId();
  const isOwn = value !== null && !HABIT_EMOJIS.includes(value);

  return (
    <div className={form.field}>
      <span className={form.label} id={labelId}>
        Emoji <span className={form.optional}>(optional)</span>
      </span>
      <div className={styles.grid} role="group" aria-labelledby={labelId}>
        <button
          type="button"
          className={`${styles.option} ${styles.none}`}
          aria-pressed={value === null}
          onClick={() => onChange(null)}
        >
          None
        </button>
        {HABIT_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            className={styles.option}
            aria-pressed={value === emoji}
            aria-label={emoji}
            onClick={() => onChange(emoji)}
          >
            {emoji}
          </button>
        ))}
      </div>
      <div className={styles.own}>
        <label htmlFor={ownId} className={form.hint}>
          Or type your own:
        </label>
        <input
          id={ownId}
          className={`${form.input} ${styles.ownInput}`}
          value={isOwn ? value : ''}
          maxLength={8}
          onChange={(e) => onChange(e.target.value.trim() || null)}
          placeholder="🙂"
        />
      </div>
    </div>
  );
}
