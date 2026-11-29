// THE ONLY FILE THAT SAVES OR LOADS APP DATA.
//
// Today it uses the browser's localStorage. Every function is `async` (returns a Promise)
// even though localStorage is instant — that way, when we switch to a real database
// (e.g. Supabase), we only rewrite the inside of these functions and nothing else changes.
//
// So far: settings, user, tasks, classifier memory, work sessions and the running timer.
// Habits come in a later sprint.
import type {
  ActiveTimer,
  ClassifierMemory,
  Id,
  LocalDate,
  Session,
  Settings,
  Task,
  User,
} from './types';

import { addDays, fromLocalDate, isPretendDateActive } from './logic/dates';

type KeyName =
  'schemaVersion' | 'settings' | 'user' | 'tasks' | 'classifier' | 'sessions' | 'activeTimer';

/**
 * The localStorage key for one kind of data.
 * Test mode (a "?today=…" link) uses SEPARATE keys, so pretending it's another day
 * (which makes rollover move tasks) never changes the user's real data.
 */
function key(name: KeyName): string {
  return `${isPretendDateActive() ? 'focusflow-test:' : 'focusflow:'}${name}`;
}

/** Bump this when the shape of saved data changes, and add a migration below. */
// History: 1 = first version · 2 = tasks have a `priority` (older tasks become 'medium').
export const SCHEMA_VERSION = 2;

export const DEFAULT_SETTINGS: Settings = {
  soundOn: true,
  volume: 0.7,
  soundTheme: 'arcade',
  focusMode: 'official',
  timelineStartHour: 6,
  timelineEndHour: 24,
};

/** Thrown when the browser refuses to save (usually because storage is full). */
export class StorageError extends Error {}

// ---------------------------------------------------------------------------
// Private helpers: the only places that touch localStorage directly.
// ---------------------------------------------------------------------------

function readKey<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    // Damaged data (e.g. edited by hand) — use the fallback instead of crashing the app.
    console.warn(`FocusFlow: could not read "${key}", using default value.`);
    return fallback;
  }
}

function writeKey(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new StorageError(
      'Your browser storage is full, so this change could not be saved. ' +
        'Export a backup and delete old data to free up space.',
    );
  }
}

// ---------------------------------------------------------------------------
// Start-up
// ---------------------------------------------------------------------------

/**
 * Call once when the app starts. Records the data version and, in future versions,
 * upgrades older saved data to the new shape ("migrations").
 */
export async function initStorage(): Promise<void> {
  const saved = readKey<number | null>(key('schemaVersion'), null);
  if (saved === SCHEMA_VERSION) return;
  // Run each upgrade step the saved data hasn't had yet, oldest first.
  if (saved === null || saved < 2) migrateToV2();
  writeKey(key('schemaVersion'), SCHEMA_VERSION);
}

/** Version 2 added task priority: every existing task becomes Medium. */
function migrateToV2(): void {
  const tasks = readKey<unknown>(key('tasks'), []);
  if (!Array.isArray(tasks) || tasks.length === 0) return;
  writeKey(
    key('tasks'),
    tasks.map((t: Partial<Task>) => ({ ...t, priority: t.priority ?? 'medium' })),
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** Returns saved settings, filling in defaults for anything missing. */
export async function getSettings(): Promise<Settings> {
  const saved = readKey<Partial<Settings>>(key('settings'), {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: Settings): Promise<void> {
  writeKey(key('settings'), settings);
}

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

/** Returns the user, or null on the very first visit (the app then shows the welcome screen). */
export async function getUser(): Promise<User | null> {
  const user = readKey<User | null>(key('user'), null);
  return user && typeof user.name === 'string' && user.name.trim() ? user : null;
}

export async function saveUser(user: User): Promise<void> {
  writeKey(key('user'), user);
}

// ---------------------------------------------------------------------------
// Tasks (active and completed are kept together; `status` tells them apart)
// ---------------------------------------------------------------------------

function readTasks(): Task[] {
  const tasks = readKey<unknown>(key('tasks'), []);
  if (!Array.isArray(tasks)) return [];
  // Safety net: a task without a priority (e.g. from an old backup) counts as Medium.
  return (tasks as Task[]).map((t) => (t.priority ? t : { ...t, priority: 'medium' }));
}

/** All tasks, active and completed. */
export async function getTasks(): Promise<Task[]> {
  return readTasks();
}

/** Only completed tasks, newest first (for Completed history). */
export async function getCompletedTasks(): Promise<Task[]> {
  return readTasks()
    .filter((t) => t.status === 'completed')
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}

/** Adds a new task, or replaces the saved task with the same id. */
export async function saveTask(task: Task): Promise<void> {
  await saveTasks([task]);
}

/** Saves several tasks at once (e.g. after rollover or drag-and-drop). */
export async function saveTasks(changed: Task[]): Promise<void> {
  const byId = new Map(readTasks().map((t) => [t.id, t]));
  for (const task of changed) byId.set(task.id, task);
  writeKey(key('tasks'), [...byId.values()]);
}

export async function deleteTask(id: Id): Promise<void> {
  writeKey(
    key('tasks'),
    readTasks().filter((t) => t.id !== id),
  );
}

// ---------------------------------------------------------------------------
// Classifier memory (words learned from the user's Personal/Official answers)
// ---------------------------------------------------------------------------

export async function getClassifierMemory(): Promise<ClassifierMemory> {
  const memory = readKey<unknown>(key('classifier'), {});
  return memory && typeof memory === 'object' && !Array.isArray(memory)
    ? (memory as ClassifierMemory)
    : {};
}

export async function saveClassifierMemory(memory: ClassifierMemory): Promise<void> {
  writeKey(key('classifier'), memory);
}

// ---------------------------------------------------------------------------
// Work sessions (one per stretch of focused work) and the running timer
// ---------------------------------------------------------------------------

function readSessions(): Session[] {
  const sessions = readKey<unknown>(key('sessions'), []);
  return Array.isArray(sessions) ? (sessions as Session[]) : [];
}

/**
 * Work sessions, oldest first. With `from` and `to` (both included), only sessions that touch
 * those days are returned (a session crossing midnight counts for both days).
 * Without them, every session is returned (used to add up the total time on a task).
 */
export async function getSessions(from?: LocalDate, to?: LocalDate): Promise<Session[]> {
  const all = readSessions().sort((a, b) => a.start - b.start);
  if (!from || !to) return all;
  const rangeStart = fromLocalDate(from).getTime();
  const rangeEnd = fromLocalDate(addDays(to, 1)).getTime(); // midnight after `to`
  return all.filter((s) => s.end > rangeStart && s.start < rangeEnd);
}

export async function addSession(session: Session): Promise<void> {
  writeKey(key('sessions'), [...readSessions(), session]);
}

/** The timer that is running or paused, or null. Saved so it survives a page refresh. */
export async function getActiveTimer(): Promise<ActiveTimer | null> {
  const timer = readKey<ActiveTimer | null>(key('activeTimer'), null);
  return timer && typeof timer.taskId === 'string' ? timer : null;
}

/** Saves the timer; pass null when it is stopped. */
export async function saveActiveTimer(timer: ActiveTimer | null): Promise<void> {
  writeKey(key('activeTimer'), timer);
}
