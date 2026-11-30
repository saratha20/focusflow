// Focus timer maths. Plain functions (no React, no storage) so they are easy to test.
//
// How the timer works: we never store "elapsed seconds". We only store moments in time:
// - while running, `segmentStart` = when the current stretch of work began;
// - every Pause or Stop turns that stretch into a saved work Session (start → end).
// The time on screen is simply "saved sessions of this run + (now − segmentStart)".
// So a page refresh loses nothing, and paused time is never counted.
import type { ActiveTimer, Id, Session, Task, Timestamp } from '../types';

/** What a Pause or Stop gives back: the new timer (null = no timer) and the session to save. */
export interface TimerChange {
  timer: ActiveTimer | null;
  session: Session | null;
}

/** Starts a fresh timer on a task, or on one of its sub-tasks. */
export function startTimer(taskId: Id, subTaskId: Id | null, now: Timestamp): ActiveTimer {
  return { taskId, subTaskId, status: 'running', segmentStart: now, runStartedAt: now };
}

/**
 * Turns the stretch of work that is running right now into a Session (start → now).
 * Returns null if the timer is paused or no time has passed. Copies the task's name and
 * category, so history still reads correctly if the task is renamed or deleted later.
 */
export function finishSegment(
  timer: ActiveTimer,
  task: Task,
  now: Timestamp,
  newId: () => Id = () => crypto.randomUUID(),
): Session | null {
  if (timer.status !== 'running' || timer.segmentStart === null) return null;
  if (now <= timer.segmentStart) return null;
  const subTask = timer.subTaskId ? task.subTasks.find((s) => s.id === timer.subTaskId) : undefined;
  return {
    id: newId(),
    taskId: task.id,
    subTaskId: timer.subTaskId,
    taskTitle: task.title,
    subTaskTitle: subTask?.title ?? null,
    category: task.category,
    start: timer.segmentStart,
    end: now,
  };
}

/** Pause: the running stretch is saved as a session; the paused time after it is not counted. */
export function pauseTimer(
  timer: ActiveTimer,
  task: Task,
  now: Timestamp,
  newId?: () => Id,
): TimerChange {
  if (timer.status === 'paused') return { timer, session: null };
  return {
    timer: { ...timer, status: 'paused', segmentStart: null },
    session: finishSegment(timer, task, now, newId),
  };
}

/** Resume: a new stretch of work starts now (resuming starts a new session). */
export function resumeTimer(timer: ActiveTimer, now: Timestamp): ActiveTimer {
  if (timer.status === 'running') return timer;
  return { ...timer, status: 'running', segmentStart: now };
}

/** Stop: saves the running stretch (if any) and removes the timer. */
export function stopTimer(
  timer: ActiveTimer,
  task: Task,
  now: Timestamp,
  newId?: () => Id,
): TimerChange {
  return { timer: null, session: finishSegment(timer, task, now, newId) };
}

const lengthOf = (s: Session) => Math.max(0, s.end - s.start);

/**
 * The time shown on the timer bar: everything worked since Start was clicked, minus pauses.
 * = sessions saved during this run + the stretch that is running now.
 */
export function elapsedMs(timer: ActiveTimer, sessions: Session[], now: Timestamp): number {
  const saved = sessions
    .filter(
      (s) =>
        s.taskId === timer.taskId &&
        s.subTaskId === timer.subTaskId &&
        s.start >= timer.runStartedAt,
    )
    .reduce((sum, s) => sum + lengthOf(s), 0);
  const running =
    timer.status === 'running' && timer.segmentStart !== null
      ? Math.max(0, now - timer.segmentStart)
      : 0;
  return saved + running;
}

/**
 * Total time ever spent on a task, across all days (used in "You completed … in 42 min!").
 * Pass a sub-task id to count only that sub-task's sessions.
 */
export function timeSpentMs(sessions: Session[], taskId: Id, subTaskId?: Id): number {
  return sessions
    .filter((s) => s.taskId === taskId && (subTaskId === undefined || s.subTaskId === subTaskId))
    .reduce((sum, s) => sum + lengthOf(s), 0);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The big clock on the timer bar, e.g. "00:42:18". */
export function formatClock(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${pad(hours)}:${pad(minutes)}:${pad(totalSeconds % 60)}`;
}

/**
 * A friendly length of time, e.g. "45 sec", "42 min", "1 h 5 min", "2 h".
 * Minutes are rounded to the NEAREST minute (1 min 34 s → "2 min"), the same everywhere,
 * so the per-block times on the Productivity tab add up to the total (owner's Sprint 6 test).
 */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  if (totalSeconds < 60) return `${totalSeconds} sec`;
  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/** What is being timed, for messages: "Task › Sub-task", or just "Task". */
export function workName(task: Task | undefined, subTaskId: Id | null): string {
  if (!task) return 'this task';
  const sub = subTaskId ? task.subTasks.find((s) => s.id === subTaskId) : undefined;
  return sub ? `${task.title} › ${sub.title}` : task.title;
}
