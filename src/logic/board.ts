// What the Today board shows: which cards, in which column and order, and their badges.
// Plus the rule for saving a new arrangement after drag-and-drop.
import type { Category, Id, LocalDate, SubTask, Task } from '../types';
import { daysBetween, formatShortDate } from './dates';
import { priorityRank } from './priority';

export interface BoardCard {
  task: Task;
  /**
   * Sub-tasks planned for this day when the main task itself is planned for ANOTHER day.
   * (The card then appears on this day because of them — requirements section 1.)
   */
  subTasksForDay: SubTask[];
}

export type BoardColumns = Record<Category, BoardCard[]>;

/**
 * Card order in a column: High priority first, then Medium, then Low.
 * Inside the same priority: the saved position (oldest first if two have the same position).
 */
const byPriorityThenOrder = (a: Task, b: Task) =>
  priorityRank(a.priority) - priorityRank(b.priority) ||
  a.order - b.order ||
  a.createdAt - b.createdAt;

/** Sub-tasks planned for `day` when the main task is planned for ANOTHER day. */
function subTasksPlannedFor(task: Task, day: LocalDate): SubTask[] {
  if (task.plannedDate === day) return [];
  return task.subTasks.filter((s) => !s.done && s.plannedDate === day);
}

/** Does this task have a card on the board of `day`? (Active, and planned that day itself or
 *  through one of its unfinished sub-tasks.) */
export function isOnDay(task: Task, day: LocalDate): boolean {
  if (task.status !== 'active') return false;
  return task.plannedDate === day || subTasksPlannedFor(task, day).length > 0;
}

/** The Personal and Official columns for one day. */
export function buildBoard(tasks: Task[], day: LocalDate): BoardColumns {
  const columns: BoardColumns = { personal: [], official: [] };
  const onDay = tasks.filter((t) => isOnDay(t, day)).sort(byPriorityThenOrder);
  for (const task of onDay) {
    columns[task.category].push({ task, subTasksForDay: subTasksPlannedFor(task, day) });
  }
  return columns;
}

export interface CardStatus {
  /** e.g. "Due today", "Due 30 Nov", or null when there is no deadline. */
  dueLabel: string | null;
  overdue: boolean;
  /** "From yesterday" / "Rolled over 3×", or null if it was never rolled over. */
  rolledLabel: string | null;
  subDone: number;
  subTotal: number;
}

/** Everything a card needs to show its small labels and badges. */
export function cardStatus(task: Task, today: LocalDate): CardStatus {
  const { deadline, rolloverCount } = task;
  let dueLabel: string | null = null;
  if (deadline) dueLabel = deadline === today ? 'Due today' : `Due ${formatShortDate(deadline)}`;

  let rolledLabel: string | null = null;
  if (rolloverCount === 1) rolledLabel = 'From yesterday';
  else if (rolloverCount > 1) rolledLabel = `Rolled over ${rolloverCount}×`;

  return {
    dueLabel,
    overdue: deadline !== null && daysBetween(deadline, today) > 0, // today is after the deadline
    rolledLabel,
    subDone: task.subTasks.filter((s) => s.done).length,
    subTotal: task.subTasks.length,
  };
}

/** The card ids in each column, top to bottom (what drag-and-drop works with). */
export type BoardArrangement = Record<Category, Id[]>;

/**
 * After drag-and-drop: gives every card its new position (and new category if it was
 * dropped on the other list). Returns ONLY the tasks that changed, so only those are saved.
 */
export function applyBoardOrder(tasks: Task[], arrangement: BoardArrangement): Task[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const rank = (id: Id) => priorityRank(byId.get(id)?.priority ?? 'medium');
  const changed: Task[] = [];
  for (const category of ['personal', 'official'] as const) {
    // Drag-and-drop only reorders WITHIN the same priority: a card dropped among cards of another
    // priority snaps back to the nearest end of its own group. (JavaScript's sort keeps the
    // dropped order for cards with the same priority.)
    const ids = [...arrangement[category]].sort((a, b) => rank(a) - rank(b));
    ids.forEach((id, index) => {
      const task = byId.get(id);
      if (!task) return;
      if (task.category !== category || task.order !== index) {
        changed.push({ ...task, category, order: index });
      }
    });
  }
  return changed;
}

/** Moves one card id from wherever it is to a column and position (used while dragging). */
export function moveInArrangement(
  arrangement: BoardArrangement,
  id: Id,
  to: Category,
  toIndex: number,
): BoardArrangement {
  const next: BoardArrangement = {
    personal: arrangement.personal.filter((x) => x !== id),
    official: arrangement.official.filter((x) => x !== id),
  };
  const index = Math.max(0, Math.min(toIndex, next[to].length));
  next[to] = [...next[to].slice(0, index), id, ...next[to].slice(index)];
  return next;
}

// ---------------------------------------------------------------------------
// Drag-and-drop drops (owner's round 3: no side strip any more). A card can be dropped:
// - on another card or on the open list → reordered there;
// - on the OTHER category's button in the "Official | Personal" switch → moved to the end of
//   that category (its drop id is "move-to-personal" / "move-to-official").
// ---------------------------------------------------------------------------

/** The drop id of the switch button that moves a card to `category`. */
export function moveToDropId(category: Category): string {
  return `move-to-${category}`;
}

/** Which category a drop id belongs to: a list ("personal"), a card id, or null if unknown. */
export function columnOfDropId(id: unknown, arrangement: BoardArrangement): Category | null {
  if (id === 'personal' || id === 'official') return id;
  if (arrangement.personal.includes(id as Id)) return 'personal';
  if (arrangement.official.includes(id as Id)) return 'official';
  return null;
}

/**
 * The board after a card is dropped. `overId` is what it was dropped on (null = nowhere:
 * the arrangement stays as it is).
 */
export function finishDrop(
  arrangement: BoardArrangement,
  cardId: Id,
  overId: unknown,
): BoardArrangement {
  for (const category of ['personal', 'official'] as const) {
    if (overId === moveToDropId(category)) {
      return moveInArrangement(arrangement, cardId, category, Infinity);
    }
  }
  const to = columnOfDropId(overId, arrangement);
  if (!to || overId === to) return arrangement; // dropped on an empty part of the list
  return moveInArrangement(arrangement, cardId, to, arrangement[to].indexOf(overId as Id));
}
