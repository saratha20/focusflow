// The small buttons in the timer box. One Start button for the whole board: it starts the
// timer on the picked task. Pause / Resume / Stop are icon-only (with a tooltip and a name for
// screen readers) so the box stays compact; each is still 44px for easy tapping.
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

const PauseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

const StopIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="5" y="5" width="14" height="14" rx="2" />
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
  const paused = state === 'paused';
  return (
    <div className={styles.buttons}>
      <button
        type="button"
        className={styles.pause}
        onClick={paused ? onResume : onPause}
        aria-label={paused ? 'Resume' : 'Pause'}
        title={paused ? 'Resume' : 'Pause'}
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
      <button type="button" className={styles.stop} onClick={onStop} aria-label="Stop" title="Stop">
        <StopIcon />
      </button>
    </div>
  );
}
