// The buttons on the timer bar. One Start button for the whole board (owner's Board layout
// update): it starts the timer on the picked task. Pause / Resume / Stop while a timer exists.
import styles from './TimerBar.module.css';

interface Props {
  /** empty = nothing picked (Start disabled) · ready = picked, no timer yet · running / paused. */
  state: 'empty' | 'ready' | 'running' | 'paused';
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

const PlayIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4v16l13-8z" />
  </svg>
);

export function TimerButtons({ state, onStart, onPause, onResume, onStop }: Props) {
  if (state === 'empty' || state === 'ready') {
    return (
      <div className={styles.buttons}>
        <button
          type="button"
          className={styles.start}
          onClick={onStart}
          disabled={state === 'empty'}
          title={state === 'empty' ? 'Pick a task first' : undefined}
        >
          <PlayIcon />
          Start
        </button>
      </div>
    );
  }
  return (
    <div className={styles.buttons}>
      {state === 'running' ? (
        <button type="button" className={styles.pause} onClick={onPause}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
          Pause
        </button>
      ) : (
        <button type="button" className={styles.pause} onClick={onResume}>
          <PlayIcon />
          Resume
        </button>
      )}
      <button type="button" className={styles.stop} onClick={onStop}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="5" y="5" width="14" height="14" rx="2" />
        </svg>
        Stop
      </button>
    </div>
  );
}
