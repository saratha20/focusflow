// "Recently deleted" actions for AppDataProvider: move a task to the bin, restore it,
// or delete it forever. Each one saves through storage.ts and then updates the screen.
import { useCallback, type Dispatch, type SetStateAction } from 'react';
import * as storage from '../storage';
import { nowMs, todayLocal } from '../logic/dates';
import type { Id } from '../types';
import { mergeTasks, rollTasksTo, type Loaded } from './loadAppData';

type SetLoaded = Dispatch<SetStateAction<Loaded | null>>;

export function useBinActions(setLoaded: SetLoaded, timerTaskId: Id | null) {
  /** "Delete": the task leaves every list and goes to Recently deleted (for 30 days). */
  const removeTask = useCallback(
    async (id: Id) => {
      const item = await storage.moveTaskToBin(id, nowMs());
      if (!item) return;
      // If the deleted task was being timed, the timer stops. (Its past sessions are kept.)
      const timerWasOnIt = timerTaskId === id;
      if (timerWasOnIt) await storage.saveActiveTimer(null);
      setLoaded((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.filter((t) => t.id !== id),
              deletedTasks: [...prev.deletedTasks.filter((d) => d.task.id !== id), item],
              activeTimer: timerWasOnIt ? null : prev.activeTimer,
            }
          : prev,
      );
    },
    [setLoaded, timerTaskId],
  );

  /**
   * "Restore" / "Undo": the task comes back exactly as it was. If its planned day is now in
   * the past, the normal rollover runs (and overdue shows as usual).
   */
  const restoreDeletedTask = useCallback(
    async (id: Id) => {
      const task = await storage.restoreTaskFromBin(id);
      if (!task) return;
      const [rolled] = await rollTasksTo([task], todayLocal());
      setLoaded((prev) =>
        prev
          ? {
              ...prev,
              tasks: mergeTasks(prev.tasks, [rolled ?? task]),
              deletedTasks: prev.deletedTasks.filter((d) => d.task.id !== id),
            }
          : prev,
      );
    },
    [setLoaded],
  );

  /** "Delete forever" (one id) and "Empty bin" (every id). Can't be undone. */
  const deleteForever = useCallback(
    async (ids: Id[]) => {
      await storage.deleteFromBinForever(ids);
      setLoaded((prev) =>
        prev
          ? { ...prev, deletedTasks: prev.deletedTasks.filter((d) => !ids.includes(d.task.id)) }
          : prev,
      );
    },
    [setLoaded],
  );

  return { removeTask, restoreDeletedTask, deleteForever };
}
