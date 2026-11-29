// Rules for the "All done for today!" celebration.
import type { LocalDate, Session, Task } from '../types';
import { buildBoard } from './board';
import { addDays, fromLocalDate, toLocalDate } from './dates';

/** How many cards the Today board shows for a day (both lists together). */
function cardCount(tasks: Task[], day: LocalDate): number {
  const board = buildBoard(tasks, day);
  return board.personal.length + board.official.length;
}

/**
 * True when a change (like completing a task) just emptied the day's board:
 * there WAS at least one card before, and now there are none.
 * (An empty board because nothing was planned is not "all done".)
 */
export function finishedTheDay(before: Task[], after: Task[], day: LocalDate): boolean {
  return cardCount(before, day) > 0 && cardCount(after, day) === 0;
}

export interface DayStats {
  /** Tasks marked complete on this day. */
  tasksDone: number;
  /** Focused time on this day (only the part of each session that falls inside the day). */
  focusedMs: number;
}

/** The little summary on the all-done screen. */
export function dayStats(tasks: Task[], sessions: Session[], day: LocalDate): DayStats {
  const tasksDone = tasks.filter(
    (t) =>
      t.status === 'completed' &&
      t.completedAt !== null &&
      toLocalDate(new Date(t.completedAt)) === day,
  ).length;

  const dayStart = fromLocalDate(day).getTime();
  const dayEnd = fromLocalDate(addDays(day, 1)).getTime();
  let focusedMs = 0;
  for (const s of sessions) {
    // Only count the overlap with this day (a session can run past midnight).
    const overlap = Math.min(s.end, dayEnd) - Math.max(s.start, dayStart);
    if (overlap > 0) focusedMs += overlap;
  }
  return { tasksDone, focusedMs };
}
