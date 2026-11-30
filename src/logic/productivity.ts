// Productivity tab maths: the day timeline, the day summary and the weekly chart.
// Plain functions with the day (and "now") passed in, so tests can use fixed dates.
//
// Rules (DESIGN.md section 6 and decisions 9, 19, 55–58):
// - A session crossing midnight is split: each day only gets the part inside that day.
// - The timeline normally shows 6 AM – 12 AM (from Settings), but grows to show sessions
//   outside those hours (e.g. 1 AM).
// - Pausing ends a session, so the space between two blocks is a break (untracked time).
import type {
  ActiveTimer,
  Category,
  Habit,
  HabitLog,
  Id,
  LocalDate,
  Session,
  Task,
  Timestamp,
} from '../types';
import { addDays, daysInRange, formatLongDate, fromLocalDate, toLocalDate } from './dates';
import { habitStartDay, isHabitDone } from './habits';

const MINUTE = 60_000;

/** The first and last moment of a day (the end is the next day's midnight). */
function dayBounds(day: LocalDate): { dayStart: Timestamp; dayEnd: Timestamp } {
  return {
    dayStart: fromLocalDate(day).getTime(),
    dayEnd: fromLocalDate(addDays(day, 1)).getTime(),
  };
}

/** The part of each session that falls inside `day` (sessions outside it are left out). */
function clipToDay(sessions: Session[], day: LocalDate): Session[] {
  const { dayStart, dayEnd } = dayBounds(day);
  return sessions
    .filter((s) => s.end > dayStart && s.start < dayEnd)
    .map((s) => ({ ...s, start: Math.max(s.start, dayStart), end: Math.min(s.end, dayEnd) }));
}

/**
 * The stretch being timed right now, as a session that ends "now" — so the timeline and totals
 * include work in progress. Null when no timer is running (a paused timer has nothing to add).
 */
export function liveSession(
  timer: ActiveTimer | null,
  tasks: Task[],
  now: Timestamp,
): Session | null {
  if (!timer || timer.status !== 'running' || timer.segmentStart === null) return null;
  const task = tasks.find((t) => t.id === timer.taskId);
  if (!task || now <= timer.segmentStart) return null;
  const sub = timer.subTaskId ? task.subTasks.find((s) => s.id === timer.subTaskId) : undefined;
  return {
    id: 'live',
    taskId: task.id,
    subTaskId: sub?.id ?? null,
    taskTitle: task.title,
    subTaskTitle: sub?.title ?? null,
    category: task.category,
    start: timer.segmentStart,
    end: now,
  };
}

// ---------------------------------------------------------------------------
// Day timeline
// ---------------------------------------------------------------------------

export interface TimelineBlock {
  id: Id;
  /** "Task" or "Task › Sub-task". */
  title: string;
  category: Category;
  /** Clipped to the day. */
  start: Timestamp;
  end: Timestamp;
  /** Minutes after the day's midnight (0 – 1440), for placing the block. */
  startMinute: number;
  endMinute: number;
  /** True when the block was cut at midnight (it began the day before / goes on tomorrow). */
  fromPreviousDay: boolean;
  intoNextDay: boolean;
  /** True for the stretch the timer is timing right now. */
  live: boolean;
}

/** Minutes after `day`'s midnight, using the clock on the wall (so daylight-saving days work). */
function minuteOfDay(time: Timestamp, day: LocalDate): number {
  const date = new Date(time);
  if (toLocalDate(date) !== day) return 24 * 60; // exactly the next midnight
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

/** One coloured block per session on `day`, earliest first. */
export function timelineBlocks(sessions: Session[], day: LocalDate): TimelineBlock[] {
  const { dayStart, dayEnd } = dayBounds(day);
  return sessions
    .filter((s) => s.end > dayStart && s.start < dayEnd)
    .sort((a, b) => a.start - b.start)
    .map((s) => {
      const start = Math.max(s.start, dayStart);
      const end = Math.min(s.end, dayEnd);
      return {
        id: s.id,
        title: s.subTaskTitle ? `${s.taskTitle} › ${s.subTaskTitle}` : s.taskTitle,
        category: s.category,
        start,
        end,
        startMinute: minuteOfDay(start, day),
        endMinute: minuteOfDay(end, day),
        fromPreviousDay: s.start < dayStart,
        intoNextDay: s.end > dayEnd,
        live: s.id === 'live',
      };
    });
}

/**
 * The hours the timeline shows: the usual range from Settings (e.g. 6 – 24), stretched to whole
 * hours so every block fits (decision 19: a session at 1 AM makes the timeline start at 1 AM).
 */
export function timelineHours(
  blocks: TimelineBlock[],
  startHour: number,
  endHour: number,
): { startHour: number; endHour: number } {
  let from = startHour;
  let to = endHour;
  for (const b of blocks) {
    from = Math.min(from, Math.floor(b.startMinute / 60));
    to = Math.max(to, Math.ceil(b.endMinute / 60));
  }
  return { startHour: Math.max(0, from), endHour: Math.min(24, to) };
}

export interface TimelineGap {
  start: Timestamp;
  end: Timestamp;
  /** Minutes after midnight, like the blocks. */
  startMinute: number;
  endMinute: number;
}

/** Breaks between blocks (at least `minMs` long), e.g. to write "Break · 15 min". */
export function timelineGaps(blocks: TimelineBlock[], minMs = 5 * MINUTE): TimelineGap[] {
  const gaps: TimelineGap[] = [];
  let last: TimelineBlock | null = null; // the block that ends latest so far
  for (const b of blocks) {
    if (last && b.start - last.end >= minMs) {
      gaps.push({
        start: last.end,
        end: b.start,
        startMinute: last.endMinute,
        endMinute: b.startMinute,
      });
    }
    if (!last || b.end > last.end) last = b;
  }
  return gaps;
}

// ---------------------------------------------------------------------------
// Day summary
// ---------------------------------------------------------------------------

export interface TaskTime {
  taskId: Id;
  title: string;
  category: Category;
  ms: number;
}

export interface DaySummary {
  totalMs: number;
  officialMs: number;
  personalMs: number;
  /** Time per task (sub-task sessions count for their main task), most time first. */
  perTask: TaskTime[];
  /** Tasks marked complete on this day. */
  tasksCompleted: number;
  /** Habits ticked on this day / habits that existed on this day. */
  habitsDone: number;
  habitsTotal: number;
}

export function daySummary(
  sessions: Session[],
  tasks: Task[],
  habits: Habit[],
  habitLogs: HabitLog[],
  day: LocalDate,
): DaySummary {
  const pieces = clipToDay(sessions, day);
  const length = (s: Session) => s.end - s.start;

  const byTask = new Map<Id, TaskTime>();
  for (const s of pieces) {
    const entry = byTask.get(s.taskId);
    if (entry) entry.ms += length(s);
    // The task's current name if it still exists; otherwise the name saved with the session.
    else {
      const task = tasks.find((t) => t.id === s.taskId);
      byTask.set(s.taskId, {
        taskId: s.taskId,
        title: task?.title ?? s.taskTitle,
        category: s.category,
        ms: length(s),
      });
    }
  }

  const sum = (list: Session[]) => list.reduce((total, s) => total + length(s), 0);
  const existingHabits = habits.filter((h) => habitStartDay(h) <= day);

  return {
    totalMs: sum(pieces),
    officialMs: sum(pieces.filter((s) => s.category === 'official')),
    personalMs: sum(pieces.filter((s) => s.category === 'personal')),
    perTask: [...byTask.values()].sort((a, b) => b.ms - a.ms),
    tasksCompleted: tasks.filter(
      (t) =>
        t.status === 'completed' &&
        t.completedAt !== null &&
        toLocalDate(new Date(t.completedAt)) === day,
    ).length,
    habitsDone: existingHabits.filter((h) => isHabitDone(habitLogs, h.id, day)).length,
    habitsTotal: existingHabits.length,
  };
}

// ---------------------------------------------------------------------------
// Weekly chart
// ---------------------------------------------------------------------------

export interface DayTotal {
  day: LocalDate;
  officialMs: number;
  personalMs: number;
  totalMs: number;
}

/** Focused time for each of the 7 days starting at `weekStart` (a Monday). */
export function weeklyTotals(sessions: Session[], weekStart: LocalDate): DayTotal[] {
  return daysInRange(weekStart, addDays(weekStart, 6)).map((day) => {
    let officialMs = 0;
    let personalMs = 0;
    for (const s of clipToDay(sessions, day)) {
      if (s.category === 'official') officialMs += s.end - s.start;
      else personalMs += s.end - s.start;
    }
    return { day, officialMs, personalMs, totalMs: officialMs + personalMs };
  });
}

/**
 * The top of the chart's scale in whole hours: at least 1 h, and always above the tallest bar,
 * so bars never touch the top. E.g. tallest bar 2 h 20 min → 3.
 */
export function chartMaxHours(totals: DayTotal[]): number {
  const tallest = Math.max(0, ...totals.map((t) => t.totalMs));
  return Math.max(1, Math.ceil(tallest / 3_600_000));
}

/** Hours with one decimal for the chart labels, e.g. "2.5 h", "0 h". */
export function formatHours(ms: number): string {
  const hours = Math.round((ms / 3_600_000) * 10) / 10;
  return `${hours} h`;
}

/** A clock time, e.g. "9:05 AM". */
export function formatTime(time: Timestamp): string {
  return new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** An hour mark on the timeline: 0 → "12 AM", 6 → "6 AM", 12 → "12 PM", 24 → "12 AM". */
export function formatHourMark(hour: number): string {
  const h = hour % 24;
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 === 0 ? 12 : h % 12} ${suffix}`;
}

/** The day picker's label: "Today", "Yesterday", or e.g. "Friday, 27 November". */
export function dayLabel(day: LocalDate, today: LocalDate): string {
  if (day === today) return 'Today';
  if (day === addDays(today, -1)) return 'Yesterday';
  return formatLongDate(day);
}
