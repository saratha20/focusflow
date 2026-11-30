import styles from './TaskBits.module.css';

/** What the timer is doing with this task. null = nothing (not selected). */
export type SelectState = 'running' | 'paused' | 'selected' | null;

const LABELS = { running: 'Running', paused: 'Paused', selected: 'Selected' } as const;

/** Text tag next to the highlight ring, so the state is never shown by colour alone. */
export function TaskTag({ state }: { state: SelectState }) {
  if (!state) return null;
  return <span className={`${styles.tag} ${styles[state]}`}>{LABELS[state]}</span>;
}
