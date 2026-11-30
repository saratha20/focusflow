// "Pick a task, then press Start" (owner's Board layout update): which task is selected for the
// timer bar, and what clicking a task should do. Plain functions so they are easy to test.
import type { ActiveTimer, Id, LocalDate, SubTask, Task, TimerSelection } from '../types';
import { isOnDay } from './board';

/** The sub-tasks that can still be picked on the timer bar (unfinished ones, in checklist order). */
export function pickableSubTasks(task: Task): SubTask[] {
  return task.subTasks.filter((s) => !s.done).sort((a, b) => a.order - b.order);
}

/**
 * Checks a selection is still valid on `today`'s board.
 * - The task was completed, deleted or moved off today → null (selection cleared).
 * - The chosen sub-task was ticked or removed → the whole task stays selected.
 */
export function checkSelection(
  selection: TimerSelection | null,
  tasks: Task[],
  today: LocalDate,
): TimerSelection | null {
  if (!selection) return null;
  const task = tasks.find((t) => t.id === selection.taskId);
  if (!task || !isOnDay(task, today)) return null;
  const subStillOpen =
    selection.subTaskId !== null &&
    pickableSubTasks(task).some((s) => s.id === selection.subTaskId);
  return subStillOpen ? selection : { taskId: task.id, subTaskId: null };
}

/** True when two selections point at the same task and sub-task (both null counts as equal). */
export function sameSelection(a: TimerSelection | null, b: TimerSelection | null): boolean {
  if (a === null || b === null) return a === b;
  return a.taskId === b.taskId && a.subTaskId === b.subTaskId;
}

/**
 * What clicking a task card / row does:
 * - no timer → 'select' it;
 * - a timer (running or paused) on this same task → 'nothing' (it's already the one);
 * - a timer on a different task → 'askSwitch' ("Switch to …? The current timer will stop.").
 */
export function clickTaskAction(
  activeTimer: ActiveTimer | null,
  taskId: Id,
): 'select' | 'nothing' | 'askSwitch' {
  if (!activeTimer) return 'select';
  return activeTimer.taskId === taskId ? 'nothing' : 'askSwitch';
}
