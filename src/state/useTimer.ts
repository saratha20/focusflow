// Timer actions: start, pause, resume, stop. The maths lives in src/logic/timer.ts;
// this file just applies it to the current timer and saves the result through storage.
import { useCallback } from 'react';
import { nowMs } from '../logic/dates';
import {
  elapsedMs,
  pauseTimer,
  resumeTimer,
  startTimer,
  stopTimer,
  type TimerChange,
} from '../logic/timer';
import type { ActiveTimer, Id, Session } from '../types';
import { useAppData } from './useAppData';

/** What Stop hands back, so the "Did you complete this task?" question knows what was stopped. */
export interface StoppedTimer {
  timer: ActiveTimer;
  /** Time worked in this run (since Start was clicked, without pauses). */
  runMs: number;
  /** The last stretch of work that Stop just saved (null if the timer was paused). */
  session: Session | null;
}

export function useTimer() {
  const { tasks, sessions, activeTimer, addSession, setActiveTimer } = useAppData();

  /** Saves the finished session (if any) and the new timer state. */
  const apply = useCallback(
    async (change: TimerChange) => {
      if (change.session) await addSession(change.session);
      await setActiveTimer(change.timer);
    },
    [addSession, setActiveTimer],
  );

  const stop = useCallback(async (): Promise<StoppedTimer | null> => {
    if (!activeTimer) return null;
    const task = tasks.find((t) => t.id === activeTimer.taskId);
    const now = nowMs();
    const change: TimerChange = task
      ? stopTimer(activeTimer, task, now)
      : { timer: null, session: null }; // the task has gone: just clear the timer
    const runMs = elapsedMs(activeTimer, sessions, now);
    await apply(change);
    return { timer: activeTimer, runMs, session: change.session };
  }, [activeTimer, tasks, sessions, apply]);

  /** Starts a timer. If another one is running it is stopped first (only one at a time). */
  const start = useCallback(
    async (taskId: Id, subTaskId: Id | null) => {
      if (activeTimer) await stop();
      await setActiveTimer(startTimer(taskId, subTaskId, nowMs()));
    },
    [activeTimer, stop, setActiveTimer],
  );

  const pause = useCallback(async () => {
    const task = activeTimer && tasks.find((t) => t.id === activeTimer.taskId);
    if (activeTimer && task) await apply(pauseTimer(activeTimer, task, nowMs()));
  }, [activeTimer, tasks, apply]);

  const resume = useCallback(async () => {
    if (activeTimer) await setActiveTimer(resumeTimer(activeTimer, nowMs()));
  }, [activeTimer, setActiveTimer]);

  return { activeTimer, start, pause, resume, stop };
}
