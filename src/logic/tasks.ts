// Rules for creating and scheduling tasks. Plain functions (no React, no storage),
// so they are easy to test. Components call these, then save the result via storage.ts.
import type { Category, Id, LocalDate, SubTask, Task, Timestamp } from '../types';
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
