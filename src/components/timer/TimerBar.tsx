// The slim dark timer bar: ONE line, about 56px tall, sticky at the top while you scroll
// (owner's review of the Board layout update):
//   status dot · task name (› sub-task) · Official/Personal · time · Pause · Stop
// - Today tab: always shown. Nothing picked → "Pick a task" + a disabled Start. A picked task →
//   its name, a small "What to time" menu (when it has sub-tasks) and Start.
// - Other tabs: only shown while a timer exists (running or paused).
import { elapsedMs, formatClock } from '../../logic/timer';
import { useAppData } from '../../state/useAppData';
import { useNow } from '../../state/useNow';
import { useTimer } from '../../state/useTimer';
import { useTimerFlow } from '../../state/useTimerFlow';
import { CategoryPill } from '../common/CategoryPill';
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
  // The status in words too, so the dot's colour is never the only signal.
  const status = timed ? (running ? 'Working on' : 'Paused') : task ? 'Selected' : null;
  const dotClass = running ? styles.dot : `${styles.dot} ${styles.pausedDot}`;
  const fullName = task ? `${task.title}${sub ? ` › ${sub.title}` : ''}` : undefined;

  return (
    <section
      className={task ? styles.bar : `${styles.bar} ${styles.idle}`}
      aria-label="Current task timer"
    >
      {/* Dot, status, name and Official/Personal stay together (one line on phones too). */}
      <div className={styles.what}>
        <div className={dotClass} aria-hidden="true" />
        {status && <span className={styles.status}>{status}</span>}
        <p className={styles.name} aria-live="polite" title={fullName}>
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
        {task && <CategoryPill category={task.category} />}
      </div>
      {task && !timed && (
        <SubTaskPicker
          task={task}
          chosenId={selected?.subTaskId ?? null}
          onChoose={(subTaskId) => select(task.id, subTaskId)}
        />
      )}
      {timed && (
        <span className={styles.clock} role="timer" aria-label={`Time worked: ${clock}`}>
          {clock}
        </span>
      )}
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
