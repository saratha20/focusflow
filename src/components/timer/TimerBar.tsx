// The compact dark timer box (owner's final Board layout): NOT full width, about 260–340px.
//   Line 1: status dot · task name (› sub-task) · Official/Personal pill
//   Line 2: the time (monospace) and the status in words
//   Right:  small buttons — Start, or Pause/Resume + Stop
// - Today tab: always shown, in the sticky row next to the switches. Nothing picked →
//   "Pick a task", 00:00:00 and a disabled Start. A picked task with sub-tasks → line 2 also
//   has a small "What to time" menu.
// - Other tabs: only shown while a timer exists, sticky at the top right of the page.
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
  /** true on the Today tab: show the box even when no timer exists. */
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
  const boxClass = alwaysShow ? styles.box : `${styles.box} ${styles.onOtherTab}`;

  return (
    <section className={boxClass} aria-label="Current task timer">
      <div className={styles.lines}>
        <div className={styles.line1}>
          <div className={dotClass} aria-hidden="true" />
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
        <div className={styles.line2}>
          <span
            className={timed ? styles.clock : `${styles.clock} ${styles.idleClock}`}
            role="timer"
            aria-label={`Time worked: ${clock}`}
          >
            {clock}
          </span>
          {status && <span className={styles.status}>{status}</span>}
          {task && !timed && (
            <SubTaskPicker
              task={task}
              chosenId={selected?.subTaskId ?? null}
              onChoose={(subTaskId) => select(task.id, subTaskId)}
            />
          )}
        </div>
      </div>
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
