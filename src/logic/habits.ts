// Habit rules: colours, ticking, streaks, "days done" and the week / month grids.
// Plain functions with "today" passed in, so tests can use fixed dates.
//
// Counting rules (DESIGN.md decisions 46–48, 52 and 53):
// - Days before a habit was created never count (not as done, not as missed).
// - Future days can't be ticked and don't count.
// - Today counts towards "total days" only once it's ticked — the day isn't over yet,
//   so an unticked today is not a "miss".
// - A streak is still alive while today is unticked: it counts back from yesterday.
import type { Habit, HabitColor, HabitLog, Id, LocalDate, Timestamp } from '../types';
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

// ---------------------------------------------------------------------------
// Colours: every habit gets its own pastel colour (DESIGN.md section 7).
// "Sky blue" was replaced by "Lemon" (owner's review, DESIGN.md decision 71): no sky blue
// anywhere in the app. Habits saved (or backed up) as 'sky' become 'lemon' when loaded.
// ---------------------------------------------------------------------------

export const HABIT_COLORS: HabitColor[] = ['lemon', 'lilac', 'mint', 'peach', 'pink'];

export const HABIT_COLOR_NAMES: Record<HabitColor, string> = {
  lemon: 'Lemon',
  lilac: 'Lilac',
  mint: 'Mint',
  peach: 'Peach',
  pink: 'Soft pink',
};

export function isHabitColor(value: unknown): value is HabitColor {
  return HABIT_COLORS.includes(value as HabitColor);
}

/** True when a saved habit still has the old 'sky' colour (it needs to become 'lemon'). */
export function hasOldSkyColor(habit: Partial<Habit>): boolean {
  return (habit.color as string | undefined) === 'sky';
}

/**
 * The colour for a new habit: the one used by the fewest existing habits, so every habit
 * looks different while there are colours left (ties go to the first in the palette).
 */
export function pickHabitColor(existing: Pick<Habit, 'color'>[]): HabitColor {
  const uses = (color: HabitColor) => existing.filter((h) => h.color === color).length;
  return HABIT_COLORS.reduce((best, color) => (uses(color) < uses(best) ? color : best));
}

/**
 * Gives a colour to every habit that has none (habits saved before colours existed),
 * in the order they were added. Habits that already have a colour keep it, except the old
 * 'sky', which becomes 'lemon'.
 */
export function withHabitColors(saved: Partial<Habit>[]): Habit[] {
  const habits = saved.map((h) => (hasOldSkyColor(h) ? { ...h, color: 'lemon' as const } : h));
  const done: Habit[] = habits.filter((h) => isHabitColor(h.color)) as Habit[];
  const ordered = [...habits].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const given = new Map<Partial<Habit>, Habit>();
  for (const habit of ordered) {
    if (isHabitColor(habit.color)) continue;
    const coloured = { ...habit, color: pickHabitColor(done) } as Habit;
    done.push(coloured);
    given.set(habit, coloured);
  }
  return habits.map((h) => given.get(h) ?? (h as Habit));
}

export interface HabitDraft {
  name: string;
  emoji: string | null;
  /** Left out = pick one automatically (new habits). */
  color?: HabitColor;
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
    color: draft.color ?? pickHabitColor(existing),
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
  /** Days ticked. */
  done: number;
  /** Days that count (see the rules at the top of this file). */
  total: number;
}

/** Done / total days for one habit between `from` and `to` (both included). */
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
  return { done: ticked, total };
}

/**
 * All-time "days done" for a habit card: every day since the habit was added, up to today
 * (today only once it's ticked). The same whichever week or month is on screen.
 */
export function allTimeStats(habit: Habit, logs: HabitLog[], today: LocalDate): HabitStats {
  return habitStats(habit, logs, habitStartDay(habit), today, today);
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
