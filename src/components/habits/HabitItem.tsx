import { streakLabel } from '../../logic/habits';
import type { Habit } from '../../types';
import styles from './HabitItem.module.css';

interface Props {
  habit: Habit;
  done: boolean;
  streak: number;
  onToggle: () => void;
  onEdit: () => void;
}

/** One habit in today's list: the big button ticks / unticks it, the ✎ button edits it. */
export function HabitItem({ habit, done, streak, onToggle, onEdit }: Props) {
  return (
    <li className={styles.item} data-done={done} data-habit-color={habit.color}>
      <button
        type="button"
        className={styles.tick}
        aria-pressed={done}
        aria-label={`${habit.name}: ${done ? 'done today' : 'not done yet'}. ${streakLabel(streak)}`}
        onClick={onToggle}
      >
        <span className={styles.box} aria-hidden="true">
          {done ? '✓' : ''}
        </span>
        {habit.emoji && (
          <span className={styles.emoji} aria-hidden="true">
            {habit.emoji}
          </span>
        )}
        <span className={styles.text} aria-hidden="true">
          <span className={styles.name}>{habit.name}</span>
          <span className={styles.streak}>
            {done ? 'Done today · ' : ''}
            {streakLabel(streak)}
          </span>
        </span>
      </button>
      <button
        type="button"
        className={styles.edit}
        aria-label={`Edit ${habit.name}`}
        onClick={onEdit}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      </button>
    </li>
  );
}
