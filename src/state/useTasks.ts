// Task actions used by the screens. Each one works out the new data with the plain
// functions in src/logic/ and then saves it through the app data (which calls storage.ts).
import { useCallback } from 'react';
import { learn } from '../classifier';
import { nowMs } from '../logic/dates';
import { createTask, scheduleTask, type TaskDraft } from '../logic/tasks';
import type { Category, Id, LocalDate, Task } from '../types';
import { useAppData } from './useAppData';

export function useTasks() {
  const { tasks, classifierMemory, putTasks, setClassifierMemory } = useAppData();

  /** Creates a task from the "Add to pool" wizard and returns it. */
  const addTask = useCallback(
    async (draft: TaskDraft): Promise<Task> => {
      const task = createTask(draft, { now: nowMs(), existing: tasks });
      await putTasks([task]);
      return task;
    },
    [tasks, putTasks],
  );

  /** Gives an unscheduled task a planned date (from the Task Pool panel). */
  const schedule = useCallback(
    async (id: Id, plannedDate: LocalDate) => {
      const task = tasks.find((t) => t.id === id);
      if (task) await putTasks([scheduleTask(task, plannedDate)]);
    },
    [tasks, putTasks],
  );

  /** Remembers the user's Personal/Official choice so similar tasks are auto-sorted next time. */
  const rememberCategory = useCallback(
    async (title: string, category: Category) => {
      await setClassifierMemory(learn(title, category, classifierMemory));
    },
    [classifierMemory, setClassifierMemory],
  );

  return { tasks, classifierMemory, addTask, schedule, rememberCategory };
}
