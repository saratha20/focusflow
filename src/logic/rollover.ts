// Automatic rollover (requirements section 6): when the app opens on a new day,
// unfinished tasks from earlier days move to today.
import type { LocalDate, Task } from '../types';
import { daysBetween } from './dates';

/**
 * Moves every unfinished task planned before `today` to today.
 * - `rolloverCount` goes up by the number of days moved (3 days missed = "Rolled over 3×").
 * - `originalPlannedDate` is never touched.
 * - Unfinished sub-tasks with their own earlier date move to today as well.
 * Returns ONLY the tasks that changed (so only those need saving).
 * Running it twice on the same day changes nothing the second time.
 */
export function rollover(tasks: Task[], today: LocalDate): Task[] {
  const changed: Task[] = [];

  for (const task of tasks) {
    if (task.status !== 'active') continue;

    let updated = task;
    if (task.plannedDate && daysBetween(task.plannedDate, today) > 0) {
      updated = {
        ...updated,
        plannedDate: today,
        rolloverCount: task.rolloverCount + daysBetween(task.plannedDate, today),
      };
    }

    const lateSubTask = (s: Task['subTasks'][number]) =>
      !s.done && s.plannedDate !== null && daysBetween(s.plannedDate, today) > 0;
    if (task.subTasks.some(lateSubTask)) {
      updated = {
        ...updated,
        subTasks: task.subTasks.map((s) => (lateSubTask(s) ? { ...s, plannedDate: today } : s)),
      };
    }

    if (updated !== task) changed.push(updated);
  }
  return changed;
}
