// Rules for creating and scheduling tasks. Plain functions (no React, no storage),
// so they are easy to test. Components call these, then save the result via storage.ts.
import type {
  CardColor,
  Category,
  Id,
  LocalDate,
  Priority,
  SubTask,
  Task,
  Timestamp,
} from '../types';
import { pickColor } from './colors';
import { daysBetween, formatShortDate } from './dates';

/** What the "Add to pool" wizard collects before a Task is created. */
export interface SubTaskDraft {
  title: string;
  plannedDate: LocalDate | null;
  deadline: LocalDate | null;
}

export interface TaskDraft {
  title: string;
  plannedDate: LocalDate | null;
  deadline: LocalDate | null;
  category: Category;
  priority: Priority;
  subTasks: SubTaskDraft[];
}

export const MAX_TITLE_LENGTH = 120;

// ---------------------------------------------------------------------------
// Date checks (return a friendly message, or null when everything is fine)
// ---------------------------------------------------------------------------

/** The deadline must be on or after the planned date. */
export function validateTaskDates(
  plannedDate: LocalDate | null,
  deadline: LocalDate | null,
): string | null {
  if (plannedDate && deadline && daysBetween(plannedDate, deadline) < 0) {
    return `The last day can't be before the planned day (${formatShortDate(plannedDate)}).`;
  }
  return null;
}

/** A sub-task can't end after its main task, and its own dates must be in the right order. */
export function validateSubTaskDates(
  sub: Pick<SubTaskDraft, 'plannedDate' | 'deadline'>,
  parentDeadline: LocalDate | null,
): string | null {
  if (parentDeadline && sub.deadline && daysBetween(sub.deadline, parentDeadline) < 0) {
    return `A sub-task's last day can't be after the main task's last day (${formatShortDate(parentDeadline)}).`;
  }
  if (parentDeadline && sub.plannedDate && daysBetween(sub.plannedDate, parentDeadline) < 0) {
    return `A sub-task can't be planned after the main task's last day (${formatShortDate(parentDeadline)}).`;
  }
  if (sub.plannedDate && sub.deadline && daysBetween(sub.plannedDate, sub.deadline) < 0) {
    return "The sub-task's last day can't be before its planned day.";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Creating and scheduling
// ---------------------------------------------------------------------------

interface CreateOptions {
  now: Timestamp;
  /** All existing tasks — used to choose the card's position and colour. */
  existing: Task[];
  newId?: () => Id;
  random?: () => number;
}

/** Turns a finished wizard draft into a real Task. */
export function createTask(draft: TaskDraft, options: CreateOptions): Task {
  const { now, existing, newId = () => crypto.randomUUID(), random } = options;

  // The new card goes at the bottom of its column, so its neighbour is the current last card.
  const sameColumn = existing
    .filter((t) => t.status === 'active' && t.category === draft.category)
    .sort((a, b) => a.order - b.order);
  const cardAbove = sameColumn[sameColumn.length - 1];

  const subTasks: SubTask[] = draft.subTasks.map((sub, index) => ({
    id: newId(),
    title: sub.title.trim(),
    plannedDate: sub.plannedDate,
    deadline: sub.deadline,
    done: false,
    completedAt: null,
    order: index,
  }));

  return {
    id: newId(),
    title: draft.title.trim(),
    notes: '',
    category: draft.category,
    priority: draft.priority,
    plannedDate: draft.plannedDate,
    originalPlannedDate: draft.plannedDate, // the first planned date, never changed by rollover
    deadline: draft.deadline,
    color: pickColor(cardAbove ? [cardAbove.color] : [], random),
    order: cardAbove ? cardAbove.order + 1 : 0,
    subTasks,
    status: 'active',
    createdAt: now,
    completedAt: null,
    rolloverCount: 0,
  };
}

/** Gives a task a planned date. `originalPlannedDate` is only filled in the first time. */
export function scheduleTask(task: Task, plannedDate: LocalDate): Task {
  return {
    ...task,
    plannedDate,
    originalPlannedDate: task.originalPlannedDate ?? plannedDate,
  };
}

// ---------------------------------------------------------------------------
// The Task Pool panel
// ---------------------------------------------------------------------------

export interface PoolGroups {
  unscheduled: Task[];
  today: Task[]; // planned for today (or earlier — rollover moves those to today in Sprint 2)
  upcoming: Task[];
}

/** Splits unfinished tasks into the three sections of the Task Pool panel. */
export function groupPoolTasks(tasks: Task[], today: LocalDate): PoolGroups {
  const active = tasks.filter((t) => t.status === 'active');
  const byDate = (a: Task, b: Task) =>
    daysBetween(b.plannedDate!, a.plannedDate!) || a.createdAt - b.createdAt;

  return {
    unscheduled: active.filter((t) => !t.plannedDate).sort((a, b) => a.createdAt - b.createdAt),
    today: active
      .filter((t) => t.plannedDate && daysBetween(t.plannedDate, today) >= 0)
      .sort(byDate),
    upcoming: active
      .filter((t) => t.plannedDate && daysBetween(t.plannedDate, today) < 0)
      .sort(byDate),
  };
}

/** Number shown on the "Task Pool" badge: every unfinished task. */
export function poolCount(tasks: Task[]): number {
  return tasks.filter((t) => t.status === 'active').length;
}

// ---------------------------------------------------------------------------
// Editing an existing task (the edit popup)
// ---------------------------------------------------------------------------

/** One sub-task row in the edit popup. `id` is missing for sub-tasks added in the popup. */
export interface SubTaskEdit extends SubTaskDraft {
  id?: Id;
}

/** Everything the edit popup can change. */
export interface TaskEdits {
  title: string;
  plannedDate: LocalDate | null;
  deadline: LocalDate | null;
  category: Category;
  priority: Priority;
  color: CardColor;
  notes: string;
  subTasks: SubTaskEdit[];
}

export const MAX_NOTES_LENGTH = 2000;

/**
 * Same checks as the wizard. Returns the first problem as a friendly message, or null.
 *
 * `before` = the task's values when the popup opened. Date rules are only checked for dates
 * the user CHANGED in the popup. Rollover moves an unfinished task's planned day to today, so an
 * overdue task always has its planned day after its last day (allowed, DESIGN.md decision 11):
 * editing just its notes or colour must still save.
 */
export function validateTaskEdits(edits: TaskEdits, before?: TaskEdits): string | null {
  if (!edits.title.trim()) return 'The task needs a name.';

  const deadlineChanged = !before || edits.deadline !== before.deadline;
  const taskDatesChanged = deadlineChanged || edits.plannedDate !== before?.plannedDate;
  if (taskDatesChanged) {
    const datesProblem = validateTaskDates(edits.plannedDate, edits.deadline);
    if (datesProblem) return datesProblem;
  }

  const oldSubs = new Map((before?.subTasks ?? []).map((s) => [s.id, s]));
  for (const [index, sub] of edits.subTasks.entries()) {
    if (!sub.title.trim()) return `Sub-task ${index + 1} needs a name (or remove it).`;
    const old = sub.id ? oldSubs.get(sub.id) : undefined;
    const subDatesChanged =
      !old || old.plannedDate !== sub.plannedDate || old.deadline !== sub.deadline;
    if (!subDatesChanged && !deadlineChanged) continue; // nothing about it changed here
    const subProblem = validateSubTaskDates(sub, edits.deadline);
    if (subProblem) return `Sub-task ${index + 1}: ${subProblem}`;
  }
  return null;
}

interface EditOptions {
  /** All tasks — used to put the card at the bottom of its new column if the category changes. */
  existing: Task[];
  newId?: () => Id;
}

/**
 * Applies the popup's changes to a task and returns the updated task.
 * - `originalPlannedDate` is only filled in if it was still empty (it never changes after that).
 * - Existing sub-tasks keep their id and done/not-done state; new ones start as not done.
 * - Changing category moves the card to the bottom of the other column.
 * Call validateTaskEdits first.
 */
export function applyTaskEdits(task: Task, edits: TaskEdits, options: EditOptions): Task {
  const { existing, newId = () => crypto.randomUUID() } = options;
  const oldSubs = new Map(task.subTasks.map((s) => [s.id, s]));

  const subTasks: SubTask[] = edits.subTasks.map((sub, index) => {
    const old = sub.id ? oldSubs.get(sub.id) : undefined;
    return {
      id: old?.id ?? newId(),
      title: sub.title.trim(),
      plannedDate: sub.plannedDate,
      deadline: sub.deadline,
      done: old?.done ?? false,
      completedAt: old?.completedAt ?? null,
      order: index,
    };
  });

  let order = task.order;
  if (edits.category !== task.category) {
    const newColumn = existing.filter(
      (t) => t.id !== task.id && t.status === 'active' && t.category === edits.category,
    );
    order = newColumn.length > 0 ? Math.max(...newColumn.map((t) => t.order)) + 1 : 0;
  }

  return {
    ...task,
    title: edits.title.trim(),
    plannedDate: edits.plannedDate,
    originalPlannedDate: task.originalPlannedDate ?? edits.plannedDate,
    deadline: edits.deadline,
    category: edits.category,
    priority: edits.priority,
    color: edits.color,
    notes: edits.notes.trim(),
    order,
    subTasks,
    // Moving the planned day by hand is a fresh plan, so the "rolled over" badge is cleared.
    rolloverCount: edits.plannedDate === task.plannedDate ? task.rolloverCount : 0,
  };
}

/** Turns a task into the starting values for the edit popup. */
export function toTaskEdits(task: Task): TaskEdits {
  return {
    title: task.title,
    plannedDate: task.plannedDate,
    deadline: task.deadline,
    category: task.category,
    priority: task.priority,
    color: task.color,
    notes: task.notes,
    subTasks: [...task.subTasks]
      .sort((a, b) => a.order - b.order)
      .map(({ id, title, plannedDate, deadline }) => ({ id, title, plannedDate, deadline })),
  };
}

/** The question shown before deleting, e.g. "Delete 'Gym' and its 2 sub-tasks? This can't be undone." */
export function deleteConfirmMessage(task: Pick<Task, 'title' | 'subTasks'>): string {
  const count = task.subTasks.length;
  const subs = count === 0 ? '' : ` and its ${count} sub-task${count === 1 ? '' : 's'}`;
  return `Delete '${task.title}'${subs}? This can't be undone.`;
}

/** Ticks (or unticks) one sub-task. Saved straight away from the checklist. */
export function setSubTaskDone(task: Task, subTaskId: Id, done: boolean, now: Timestamp): Task {
  return {
    ...task,
    subTasks: task.subTasks.map((s) =>
      s.id === subTaskId ? { ...s, done, completedAt: done ? now : null } : s,
    ),
  };
}

/** True when a task has sub-tasks and every one of them is ticked. */
export function allSubTasksDone(task: Pick<Task, 'subTasks'>): boolean {
  return task.subTasks.length > 0 && task.subTasks.every((s) => s.done);
}

// ---------------------------------------------------------------------------
// Completing and restoring
// ---------------------------------------------------------------------------

/** Marks a task as done. It leaves the board and the pool and goes to Completed history. */
export function completeTask(task: Task, now: Timestamp): Task {
  return { ...task, status: 'completed', completedAt: now };
}

/**
 * Puts a completed task back on today's list (the "Undo" on the celebration popup, and later
 * the Restore button in Completed history). Its sessions and ticked sub-tasks are kept.
 */
export function restoreTask(task: Task, today: LocalDate): Task {
  return {
    ...scheduleTask(task, today),
    status: 'active',
    completedAt: null,
    // If it is restored on another day, it shouldn't suddenly look "rolled over".
    rolloverCount: task.plannedDate === today ? task.rolloverCount : 0,
  };
}

/** True when two sets of popup values are the same (used to spot unsaved changes). */
export function sameTaskEdits(a: TaskEdits, b: TaskEdits): boolean {
  const simple = ['title', 'plannedDate', 'deadline', 'category', 'priority', 'notes'] as const;
  if (simple.some((field) => a[field] !== b[field])) return false;
  if (a.color.bg !== b.color.bg || a.color.label !== b.color.label) return false;
  if (a.subTasks.length !== b.subTasks.length) return false;
  return a.subTasks.every((sub, i) => {
    const other = b.subTasks[i]!;
    return (
      sub.id === other.id &&
      sub.title === other.title &&
      sub.plannedDate === other.plannedDate &&
      sub.deadline === other.deadline
    );
  });
}
