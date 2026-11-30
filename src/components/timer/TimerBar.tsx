// The dark timer bar (from the mockup): what you're working on, the time, and the buttons.
// - Today tab: always shown. Nothing picked → "Pick a task" + a disabled Start. A picked task →
//   its name, a row of its sub-tasks to choose from, and Start.
// - Other tabs: only shown while a timer exists (running or paused).
import { elapsedMs, formatClock } from '../../logic/timer';
import { useAppData } from '../../state/useAppData';
import { useNow } from '../../state/useNow';
import { useTimer } from '../../state/useTimer';
import { useTimerFlow } from '../../state/useTimerFlow';
import { SubTaskPicker } from './SubTaskPicker';
import { TimerButtons } from './TimerButtons';
import styles from './TimerBar.module.css';

interface Props {
  /** true on the Today tab: show the bar even when no timer exists. */
  alwaysShow?: boolean;
}

export function TimerBar({ alwaysShow = false }: Props) {
  const { tasks, sessions } = useAppData();
  const { activeTimer, pause, resume } = useTimer();
  const { selected, select, startSelected, requestStop } = useTimerFlow();
  const running = activeTimer?.status === 'running';
  const now = useNow(running); // ticks every second while running

  const task = selected ? tasks.find((t) => t.id === selected.taskId) : undefined;
  const timed = activeTimer && task ? activeTimer : null; // a timer on a task we can show
  if (!timed && !alwaysShow) return null;

  const sub =
    task && selected?.subTaskId
      ? task.subTasks.find((s) => s.id === selected.subTaskId)
      : undefined;
  const clock = formatClock(timed ? elapsedMs(timed, sessions, now) : 0);
  const category = task?.category === 'personal' ? 'Personal' : 'Official';
  const label = timed
    ? `${running ? 'Working on' : 'Paused'} · ${category}`
    : task
      ? `Selected · ${category}`
      : 'Focus timer';
  const dotClass = running ? styles.dot : `${styles.dot} ${styles.pausedDot}`;

  return (
    <section className={styles.bar} aria-label="Current task timer">
      <div className={dotClass} aria-hidden="true" />
      <div className={styles.what}>
        <p className={styles.label}>{label}</p>
        <p className={styles.name} aria-live="polite">
          {task ? task.title : 'Pick a task'}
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
        {!task && <p className={styles.help}>Click a task below, then press Start.</p>}
        {task && !timed && (
          <SubTaskPicker
            task={task}
            chosenId={selected?.subTaskId ?? null}
            onChoose={(subTaskId) => select(task.id, subTaskId)}
          />
        )}
      </div>
      <span
        className={timed ? styles.clock : `${styles.clock} ${styles.idleClock}`}
        role="timer"
        aria-label={`Time worked: ${clock}`}
      >
        {clock}
      </span>
      <TimerButtons
        state={timed ? timed.status : task ? 'ready' : 'empty'}
        onStart={startSelected}
        onPause={() => void pause()}
        onResume={() => void resume()}
        onStop={requestStop}
      />
    </section>
  );
}
