// Habit rules: ticking, streaks, completion % and the week / month grids.
// Plain functions with "today" passed in, so tests can use fixed dates.
//
// Counting rules (DESIGN.md decisions 46–48):
// - Days before a habit was created never count (not as done, not as missed).
// - Future days can't be ticked and don't count.
// - Today counts towards "total days" only once it's ticked — the day isn't over yet,
//   so an unticked today is not a "miss" (and doesn't pull the % down every morning).
// - A streak is still alive while today is unticked: it counts back from yesterday.
import type { Habit, HabitLog, Id, LocalDate, Timestamp } from '../types';
import { addDays, daysInRange, toLocalDate } from './dates';

export const MAX_HABIT_NAME_LENGTH = 60;

/** Ideas offered on the welcome screen and in the habit form. */
export const SUGGESTED_HABITS: { name: string; emoji: string }[] = [
  { name: 'Drink 2L water', emoji: '💧' },
  { name: 'Exercise 20 min', emoji: '🏃' },
  { name: 'Read 10 pages', emoji: '📚' },
  { name: 'Meditate', emoji: '🧘' },
  { name: 'Sleep before 11 PM', emoji: '😴' },
];

/** Emoji choices in the habit form. */
export const HABIT_EMOJIS = [
  '💧',
  '🏃',
  '📚',
  '🧘',
  '😴',
  '🥗',
  '🦷',
  '✍️',
  '🎸',
  '🌿',
  '💊',
  '🚶',
];

/** The day a habit was created (stats start here). */
export function habitStartDay(habit: Habit): LocalDate {
  return toLocalDate(new Date(habit.createdAt));
}

export interface HabitDraft {
  name: string;
  emoji: string | null;
}

/** A new habit, placed after the existing ones. */
export function createHabit(
  draft: HabitDraft,
  options: { now: Timestamp; existing: Habit[]; newId?: () => Id },
): Habit {
  const { now, existing, newId = () => crypto.randomUUID() } = options;
  return {
    id: newId(),
    name: draft.name.trim().slice(0, MAX_HABIT_NAME_LENGTH),
    emoji: draft.emoji?.trim() || null,
    createdAt: now,
    order: existing.reduce((max, h) => Math.max(max, h.order + 1), 0),
  };
}

/** Habits in the order they were added. */
export function sortHabits(habits: Habit[]): Habit[] {
  return [...habits].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
}

/** The days a habit was ticked, as a quick lookup. */
export function doneDays(logs: HabitLog[], habitId: Id): Set<LocalDate> {
  return new Set(logs.filter((l) => l.habitId === habitId).map((l) => l.date));
}

export function isHabitDone(logs: HabitLog[], habitId: Id, day: LocalDate): boolean {
  return logs.some((l) => l.habitId === habitId && l.date === day);
}

/** Can this day be ticked / unticked? Only from the habit's first day up to today. */
export function canTick(habit: Habit, day: LocalDate, today: LocalDate): boolean {
  return day <= today && day >= habitStartDay(habit);
}

/** The logs after ticking (done = true) or unticking (done = false) one day. */
export function withHabitDone(
  logs: HabitLog[],
  habitId: Id,
  day: LocalDate,
  done: boolean,
  now: Timestamp,
): HabitLog[] {
  const others = logs.filter((l) => !(l.habitId === habitId && l.date === day));
  return done ? [...others, { habitId, date: day, tickedAt: now }] : others;
}

/** Days in a row, ending today (or yesterday, while today isn't ticked yet). */
export function currentStreak(habit: Habit, logs: HabitLog[], today: LocalDate): number {
  const done = doneDays(logs, habit.id);
  const start = habitStartDay(habit);
  let day = done.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (day >= start && done.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** The longest run of days in a row ever (up to today). */
export function bestStreak(habit: Habit, logs: HabitLog[], today: LocalDate): number {
  const start = habitStartDay(habit);
  const days = [...doneDays(logs, habit.id)].filter((d) => d >= start && d <= today).sort();
  let best = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && addDays(days[i - 1]!, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

export interface HabitStats {
  /** Days ticked in the period. */
  done: number;
  /** Days that count in the period (see the rules at the top of this file). */
  total: number;
  /** 0–100, rounded; null when no day counts yet (e.g. a future month). */
  percent: number | null;
}

const percentOf = (done: number, total: number) =>
  total === 0 ? null : Math.round((done / total) * 100);

/** Done / total days and % for one habit between `from` and `to` (both included). */
export function habitStats(
  habit: Habit,
  logs: HabitLog[],
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
): HabitStats {
  const done = doneDays(logs, habit.id);
  let ticked = 0;
  let total = 0;
  for (const day of daysInRange(from, to)) {
    if (!canTick(habit, day, today)) continue;
    if (done.has(day)) ticked++;
    if (day < today || done.has(day)) total++;
  }
  return { done: ticked, total, percent: percentOf(ticked, total) };
}

/** All habits together: "You completed 82% of your habits this month". */
export function overallStats(
  habits: Habit[],
  logs: HabitLog[],
  from: LocalDate,
  to: LocalDate,
  today: LocalDate,
): HabitStats {
  let done = 0;
  let total = 0;
  for (const habit of habits) {
    const stats = habitStats(habit, logs, from, to, today);
    done += stats.done;
    total += stats.total;
  }
  return { done, total, percent: percentOf(done, total) };
}

/** True when there is at least one habit and every one is ticked for today. */
export function allHabitsDone(habits: Habit[], logs: HabitLog[], today: LocalDate): boolean {
  return habits.length > 0 && habits.every((h) => isHabitDone(logs, h.id, today));
}

/**
 * What one grid square shows:
 * done = ticked · missed = past day not ticked · open = today, not ticked yet ·
 * future = can't be ticked yet · before = before the habit existed.
 */
export type DayState = 'done' | 'missed' | 'open' | 'future' | 'before';

export function dayState(
  habit: Habit,
  logs: HabitLog[],
  day: LocalDate,
  today: LocalDate,
): DayState {
  if (day > today) return 'future';
  if (day < habitStartDay(habit)) return 'before';
  if (isHabitDone(logs, habit.id, day)) return 'done';
  return day === today ? 'open' : 'missed';
}

export interface GridRow {
  habit: Habit;
  cells: { day: LocalDate; state: DayState }[];
}

/** One row per habit, one cell per day — used by the week and month grids. */
export function habitGrid(
  habits: Habit[],
  logs: HabitLog[],
  days: LocalDate[],
  today: LocalDate,
): GridRow[] {
  return sortHabits(habits).map((habit) => ({
    habit,
    cells: days.map((day) => ({ day, state: dayState(habit, logs, day, today) })),
  }));
}

/** "🔥 5 days in a row", or a gentle nudge when there's no streak yet. */
export function streakLabel(streak: number): string {
  if (streak === 0) return 'No streak yet';
  return `🔥 ${streak} ${streak === 1 ? 'day' : 'days'} in a row`;
}

/** "Drink water" or "💧 Drink water". */
export function habitLabel(habit: Pick<Habit, 'name' | 'emoji'>): string {
  return habit.emoji ? `${habit.emoji} ${habit.name}` : habit.name;
}
