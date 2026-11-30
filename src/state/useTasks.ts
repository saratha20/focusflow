// Task actions used by the screens. Each one works out the new data with the plain
// functions in src/logic/ and then saves it through the app data (which calls storage.ts).
import { useCallback } from 'react';
import { learn } from '../classifier';
import { nowMs } from '../logic/dates';
import { applyBoardOrder, type BoardArrangement } from '../logic/board';
import {
  applyTaskEdits,
  createTask,
  scheduleTask,
  setSubTaskDone,
  toTaskEdits,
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
      const problem = validateTaskEdits(edits, toTaskEdits(task)); // only checks changed dates
      if (problem) return problem;
      const updated = applyTaskEdits(task, edits, { existing: tasks });
      if (updated.category !== task.category)
        await rememberCategory(updated.title, updated.category);
      await putTasks([updated]);
      return null;
    },
    [tasks, putTasks, rememberCategory],
  );

  /** Moves a task (with its sub-tasks) to "Recently deleted". */
  const deleteTask = useCallback((id: Id) => removeTask(id), [removeTask]);

  /** Ticks or unticks a sub-task (saved straight away, no "Save" needed). */
  const tickSubTask = useCallback(
    async (taskId: Id, subTaskId: Id, done: boolean) => {
      const task = tasks.find((t) => t.id === taskId);
      if (task) await putTasks([setSubTaskDone(task, subTaskId, done, nowMs())]);
    },
    [tasks, putTasks],
  );

  /**
   * Saves the board after drag-and-drop. Cards dropped on the other column change category,
   * and the classifier learns from that (like answering "Personal or Official?").
   */
  const arrangeBoard = useCallback(
    async (arrangement: BoardArrangement) => {
      const changed = applyBoardOrder(tasks, arrangement);
      if (changed.length === 0) return;
      let memory = classifierMemory;
      for (const task of changed) {
        const before = tasks.find((t) => t.id === task.id);
        if (before && before.category !== task.category)
          memory = learn(task.title, task.category, memory);
      }
      if (memory !== classifierMemory) await setClassifierMemory(memory);
      await putTasks(changed);
    },
    [tasks, classifierMemory, putTasks, setClassifierMemory],
  );

  return {
    tasks,
    classifierMemory,
    addTask,
    schedule,
    rememberCategory,
    updateTask,
    deleteTask,
    tickSubTask,
    arrangeBoard,
  };
}
