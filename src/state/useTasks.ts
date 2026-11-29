// Task actions used by the screens. Each one works out the new data with the plain
// functions in src/logic/ and then saves it through the app data (which calls storage.ts).
import { useCallback } from 'react';
import { learn } from '../classifier';
import { nowMs } from '../logic/dates';
import {
  applyTaskEdits,
  createTask,
  scheduleTask,
  validateTaskEdits,
  type TaskDraft,
  type TaskEdits,
} from '../logic/tasks';
import type { Category, Id, LocalDate, Task } from '../types';
import { useAppData } from './useAppData';

export function useTasks() {
  const { tasks, classifierMemory, putTasks, removeTask, setClassifierMemory } = useAppData();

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

  /**
   * Saves changes from the edit popup. Returns an error message (and saves nothing) if a check
   * fails. Changing the category also teaches the classifier, like answering in the wizard.
   */
  const updateTask = useCallback(
    async (id: Id, edits: TaskEdits): Promise<string | null> => {
      const task = tasks.find((t) => t.id === id);
      if (!task) return 'This task no longer exists.';
      const problem = validateTaskEdits(edits);
      if (problem) return problem;
      const updated = applyTaskEdits(task, edits, { existing: tasks });
      if (updated.category !== task.category)
        await rememberCategory(updated.title, updated.category);
      await putTasks([updated]);
      return null;
    },
    [tasks, putTasks, rememberCategory],
  );

  /** Deletes a task and its sub-tasks for good. */
  const deleteTask = useCallback((id: Id) => removeTask(id), [removeTask]);

  return { tasks, classifierMemory, addTask, schedule, rememberCategory, updateTask, deleteTask };
}
