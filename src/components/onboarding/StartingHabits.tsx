import { useState, type KeyboardEvent } from 'react';
import {
  habitLabel,
  MAX_HABIT_NAME_LENGTH,
  SUGGESTED_HABITS,
  type HabitDraft,
} from '../../logic/habits';
import styles from './StartingHabits.module.css';

interface Props {
  value: HabitDraft[];
  onChange: (habits: HabitDraft[]) => void;
}

/** Welcome screen: pick a few starting habits (optional). Ideas to tap, or type your own. */
export function StartingHabits({ value, onChange }: Props) {
  const [own, setOwn] = useState('');
  const has = (name: string) => value.some((h) => h.name === name);
  const custom = value.filter((h) => !SUGGESTED_HABITS.some((s) => s.name === h.name));

  function toggle(idea: HabitDraft) {
    onChange(has(idea.name) ? value.filter((h) => h.name !== idea.name) : [...value, idea]);
  }

  function addOwn() {
    const name = own.trim();
    if (!name) return;
    if (!has(name)) onChange([...value, { name, emoji: null }]);
    setOwn('');
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key !== 'Enter') return;
    event.preventDefault(); // Enter adds the habit instead of finishing the welcome screen
    addOwn();
  }

  return (
    <fieldset className={styles.box}>
      <legend className={styles.legend}>
        Pick some daily habits <span className={styles.optional}>(optional)</span>
      </legend>
      <div className={styles.chips}>
        {SUGGESTED_HABITS.map((idea) => (
          <button
            key={idea.name}
            type="button"
            className={styles.chip}
            aria-pressed={has(idea.name)}
            onClick={() => toggle(idea)}
          >
            {has(idea.name) && <span aria-hidden="true">✓ </span>}
            {habitLabel(idea)}
          </button>
        ))}
        {custom.map((habit) => (
          <button
            key={habit.name}
            type="button"
            className={styles.chip}
            aria-pressed="true"
            aria-label={`Remove ${habit.name}`}
            onClick={() => toggle(habit)}
          >
            ✓ {habit.name} <span aria-hidden="true">✕</span>
          </button>
        ))}
      </div>
      <div className={styles.own}>
        <input
          className={styles.input}
          value={own}
          maxLength={MAX_HABIT_NAME_LENGTH}
          onChange={(e) => setOwn(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Or type your own…"
          aria-label="Your own habit"
        />
        <button type="button" className={styles.add} onClick={addOwn} disabled={!own.trim()}>
          Add
        </button>
      </div>
    </fieldset>
  );
}
