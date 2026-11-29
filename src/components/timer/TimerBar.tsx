// The dark timer bar (from the mockup): what you're working on, the running time,
// Pause/Resume and Stop. Shown on every tab while a timer exists.
import { elapsedMs, formatClock } from '../../logic/timer';
import { useAppData } from '../../state/useAppData';
import { useNow } from '../../state/useNow';
import { useTimer } from '../../state/useTimer';
import { useTimerFlow } from '../../state/useTimerFlow';
import styles from './TimerBar.module.css';

export function TimerBar() {
  const { tasks, sessions } = useAppData();
  const { activeTimer, pause, resume } = useTimer();
  const { requestStop } = useTimerFlow();
  const running = activeTimer?.status === 'running';
  const now = useNow(running); // ticks every second while running

  if (!activeTimer) return null;
  const task = tasks.find((t) => t.id === activeTimer.taskId);
  if (!task) return null;
  const sub = activeTimer.subTaskId
    ? task.subTasks.find((s) => s.id === activeTimer.subTaskId)
    : undefined;
  const clock = formatClock(elapsedMs(activeTimer, sessions, now));
  const category = task.category === 'official' ? 'Official' : 'Personal';

  return (
    <section className={styles.bar} aria-label="Current task timer">
      <div
        className={running ? styles.dot : `${styles.dot} ${styles.pausedDot}`}
        aria-hidden="true"
      />
      <div className={styles.what}>
        <p className={styles.label}>
          {running ? 'Working on' : 'Paused'} · {category}
        </p>
        <p className={styles.name}>
          {task.title}
          {sub && (
            <>
              {' '}
              <span className={styles.sep} aria-hidden="true">
                ›
              </span>
              <span className={styles.srOnly}>, sub-task:</span> {sub.title}
            </>
          )}
        </p>
      </div>
      <span className={styles.clock} role="timer" aria-label={`Time worked: ${clock}`}>
        {clock}
      </span>
      <div className={styles.buttons}>
        {running ? (
          <button type="button" className={styles.pause} onClick={() => void pause()}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
            Pause
          </button>
        ) : (
          <button type="button" className={styles.pause} onClick={() => void resume()}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4v16l13-8z" />
            </svg>
            Resume
          </button>
        )}
        <button type="button" className={styles.stop} onClick={requestStop}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="5" y="5" width="14" height="14" rx="2" />
          </svg>
          Stop
        </button>
      </div>
    </section>
  );
}
