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
 * The hours the timeline shows. With sessions, it zooms in on the hours that were worked, plus
 * one hour either side, so short sessions get plenty of room (owner's Sprint 6 test). This also
 * covers decision 19: a session at 1 AM simply makes the timeline start at midnight.
 * With no sessions, it's the usual range from Settings (e.g. 6 – 24).
 */
export function timelineHours(
  blocks: TimelineBlock[],
  startHour: number,
  endHour: number,
): { startHour: number; endHour: number } {
  if (blocks.length === 0) return { startHour, endHour };
  const first = Math.min(...blocks.map((b) => Math.floor(b.startMinute / 60)));
  const last = Math.max(...blocks.map((b) => Math.ceil(b.endMinute / 60)));
  return { startHour: Math.max(0, first - 1), endHour: Math.min(24, last + 1) };
}

export interface PlacedBlock {
  block: TimelineBlock;
  /** Pixels from the top of the timeline. */
  top: number;
  height: number;
  /** The break just before this block (if long enough to mention) and the space it has. */
  breakBefore: { ms: number; top: number; height: number } | null;
}

export interface PlaceOptions {
  /** Pixels for one hour. */
  hourPx: number;
  /** Every block is at least this tall, so its name fits (short sessions would be ~1px). */
  minHeight: number;
  /** The running block is at least this tall, so its "Running" tag and time fit. */
  liveMinHeight: number;
  /** Space always left between two separate blocks, so they never merge into one. */
  spacing: number;
  /** Breaks shorter than this aren't labelled (they still show as a small space). */
  minBreakMs: number;
}

/**
 * Where each block goes on the timeline. Blocks sit at their clock time, but are never shorter
 * than `minHeight`; if that would make one overlap the block before it, it is pushed down just
 * enough to leave `spacing` between them (owner's Sprint 6 test: short sessions merged).
 */
export function placeBlocks(
  blocks: TimelineBlock[],
  startHour: number,
  options: PlaceOptions,
): PlacedBlock[] {
  const { hourPx, minHeight, liveMinHeight, spacing, minBreakMs } = options;
  const toPx = (minute: number) => ((minute - startHour * 60) / 60) * hourPx;
  const placed: PlacedBlock[] = [];
  let prev: PlacedBlock | null = null;

  for (const block of blocks) {
    const prevBottom: number = prev ? prev.top + prev.height : -Infinity;
    const top: number = Math.max(toPx(block.startMinute), prevBottom + spacing);
    const height = Math.max(
      toPx(block.endMinute) - toPx(block.startMinute),
      block.live ? liveMinHeight : minHeight,
    );
    const breakMs: number = prev ? block.start - prev.block.end : 0;
    const breakBefore: PlacedBlock['breakBefore'] =
      prev && breakMs >= minBreakMs
        ? { ms: breakMs, top: prevBottom, height: top - prevBottom }
        : null;
    prev = { block, top, height, breakBefore };
    placed.push(prev);
  }
  return placed;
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
