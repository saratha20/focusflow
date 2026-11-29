// All shared TypeScript types for FocusFlow (copied from DESIGN.md section 2).

/** A calendar day in the user's local time, e.g. "2026-11-29". */
export type LocalDate = string;
/** An exact moment: milliseconds since 1 Jan 1970 (Date.now()). */
export type Timestamp = number;
export type Id = string;

export type Category = 'personal' | 'official';

/** How important a task is. New tasks are 'medium' unless the name says "urgent" etc. */
export type Priority = 'high' | 'medium' | 'low';

/** One colour pair from the card palette (see section 7). */
export interface CardColor {
  bg: string; // card background, e.g. "#DBEAFE"
  label: string; // small top bar + progress bar, e.g. "#2563EB"
}

export interface SubTask {
  id: Id;
  title: string;
  plannedDate: LocalDate | null; // null = same as parent task
  deadline: LocalDate | null; // must be <= parent deadline
  done: boolean;
  completedAt: Timestamp | null;
  order: number; // position inside the checklist
}

export interface Task {
  id: Id;
  title: string;
  notes: string;
  category: Category;
  priority: Priority; // High cards come first in each list, then Medium, then Low
  plannedDate: LocalDate | null; // the day it shows on now; null = sits in the pool, not on any day
  originalPlannedDate: LocalDate | null; // the FIRST day it was ever planned for; set once, never
  // changed by rollover (shown as "First planned: 26 Nov")
  deadline: LocalDate | null; // must be >= plannedDate
  color: CardColor;
  order: number; // position inside its column
  subTasks: SubTask[]; // stored inside the task (simple for localStorage)
  status: 'active' | 'completed';
  createdAt: Timestamp;
  completedAt: Timestamp | null;
  rolloverCount: number; // 0 = never rolled over; drives "From yesterday" / "Rolled over 2×"
}

export interface Habit {
  id: Id;
  name: string;
  emoji: string | null; // e.g. "💧"
  createdAt: Timestamp; // stats only count days from this date
  order: number;
}

/** One tick: "habit X was done on day Y". No row = not done. */
export interface HabitLog {
  habitId: Id;
  date: LocalDate;
  tickedAt: Timestamp;
}

/** One continuous block of focused work (pausing ends a session). */
export interface Session {
  id: Id;
  taskId: Id;
  subTaskId: Id | null;
  // Copies of names/category at the time, so history still reads correctly
  // if the task is renamed, recategorised or deleted later.
  taskTitle: string;
  subTaskTitle: string | null;
  category: Category;
  start: Timestamp;
  end: Timestamp;
}

/** The timer that is currently running or paused (only one at a time). Saved so it survives refresh. */
export interface ActiveTimer {
  taskId: Id;
  subTaskId: Id | null;
  status: 'running' | 'paused';
  segmentStart: Timestamp | null; // when the current running segment began (null while paused)
  runStartedAt: Timestamp; // when Start was first clicked (sessions since then belong to this run)
}

export type SoundTheme = 'arcade' | 'soft-chimes' | 'classic';

export interface Settings {
  soundOn: boolean;
  volume: number; // 0 to 1
  soundTheme: SoundTheme;
  focusMode: Category; // which column is large on the Today screen
  timelineStartHour: number; // default 6  (6 AM)
  timelineEndHour: number; // default 24 (midnight)
}

export interface User {
  name: string; // used in greetings: "Great job, Priya!"
  onboardedAt: Timestamp; // when the welcome screen was finished (no User saved = show welcome)
}

/** What the classifier has learned: per word, how often the user chose each category. */
export type ClassifierMemory = Record<string, { personal: number; official: number }>;

/** Everything in one object — used for JSON backup export/import. */
export interface BackupFile {
  app: 'focusflow';
  schemaVersion: number;
  exportedAt: Timestamp;
  user: User | null;
  settings: Settings;
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  sessions: Session[];
  classifierMemory: ClassifierMemory;
  activeTimer: ActiveTimer | null;
}

/** The three main tabs in the header. */
export type TabId = 'today' | 'habits' | 'productivity';
