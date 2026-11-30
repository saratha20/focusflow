// THE ONLY FILE THAT SAVES OR LOADS APP DATA.
//
// Today it uses the browser's localStorage. Every function is `async` (returns a Promise)
// even though localStorage is instant — that way, when we switch to a real database
// (e.g. Supabase), we only rewrite the inside of these functions and nothing else changes.
//
// Settings, user, tasks, classifier memory, habits and their ticks, work sessions,
// the running timer, and backups (export/import, "last backup" time, the auto-backup file).
import type {
  ActiveTimer,
  AutoBackupNudge,
  BackupFile,
  DeletedTask,
  ClassifierMemory,
  Habit,
  HabitLog,
  Id,
  LocalDate,
  Session,
  Settings,
  Task,
  Timestamp,
  User,
} from './types';

import { addDays, fromLocalDate, isPretendDateActive } from './logic/dates';
import { BACKUP_FORMAT_VERSION } from './logic/backup';
import { withHabitColors } from './logic/habits';
import { isTaskColor, toTaskColor } from './logic/colors';

type KeyName =
  | 'schemaVersion'
  | 'settings'
  | 'user'
  | 'tasks'
  | 'classifier'
  | 'sessions'
  | 'activeTimer'
  | 'deletedTasks'
  | 'habits'
  | 'habitLogs'
  | 'lastBackupAt'
  | 'backupReminderHiddenUntil'
  | 'autoBackupNudge';

/**
 * Notes about backups on THIS browser. They are not put into a backup file,
 * an import leaves them alone, and changing them doesn't trigger an auto-backup.
 */
const NOT_BACKED_UP = new Set([
  'schemaVersion',
  'lastBackupAt',
  'backupReminderHiddenUntil',
  'autoBackupNudge',
]);

/**
 * "focusflow:" for real data. Test mode (a "?today=…" link) uses SEPARATE keys
 * ("focusflow-test:"), so pretending it's another day (which makes rollover move tasks)
 * never changes the user's real data — and real backups never contain test data.
 */
function prefix(): string {
  return isPretendDateActive() ? 'focusflow-test:' : 'focusflow:';
}

/** The localStorage key for one kind of data. */
function key(name: KeyName): string {
  return `${prefix()}${name}`;
}

// ---------------------------------------------------------------------------
// "Something changed" signal (auto-backup listens to it)
// ---------------------------------------------------------------------------

type ChangeListener = () => void;
const changeListeners = new Set<ChangeListener>();

/** Calls `listener` after any change to backed-up data. Returns a function that stops it. */
export function onDataChange(listener: ChangeListener): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

function notifyChange(fullKey: string): void {
  const name = fullKey.slice(prefix().length);
  if (NOT_BACKED_UP.has(name)) return;
  changeListeners.forEach((listener) => listener());
}

/** Bump this when the shape of saved data changes, and add a migration below. */
// History: 1 = first version · 2 = tasks have a `priority` (older tasks become 'medium').
// ("Recently deleted" added a NEW item, `deletedTasks`, without changing any existing data,
// so it needed no new version: data and backups without it simply have an empty bin.
// Habits and their ticks were new items too, so they needed no new version.)
// 3 = habits have a `color` (older habits get one from the pastel palette).
// 4 = task colours are saved as a NAME ("lemon") instead of hex values, so the Pastel / Vibrant
//     theme can choose the shade (DESIGN.md decision 77). Tasks in the bin are converted too.
export const SCHEMA_VERSION = 4;

export const DEFAULT_SETTINGS: Settings = {
  soundOn: true,
  volume: 0.7,
  soundTheme: 'arcade',
  focusMode: 'official',
  boardView: 'cards', // older saved settings without it get this default when read
  theme: 'pastel', // Settings → Appearance; older settings without it get Pastel (today's look)
  stickyNoteLook: false,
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
  notifyChange(key);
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
  if (saved === null || saved < 3) migrateToV3();
  if (saved === null || saved < 4) migrateToV4();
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

/** Version 3 added habit colours: every existing habit gets its own pastel colour. */
function migrateToV3(): void {
  const habits = readKey<unknown>(key('habits'), []);
  if (!Array.isArray(habits) || habits.length === 0) return;
  writeKey(key('habits'), withHabitColors(habits as Partial<Habit>[]));
}

/**
 * Version 4 saves task colours as names: an old { bg, label } pair becomes its matching name
 * (Blue → Sky, Violet → Lavender, Green → Mint; see toTaskColor). Also runs for old backups,
 * because importBackup calls initStorage afterwards.
 */
function migrateToV4(): void {
  const tasks = readKey<unknown>(key('tasks'), []);
  if (Array.isArray(tasks) && tasks.length > 0) {
    writeKey(key('tasks'), tasks.map(withColorName));
  }
  const bin = readKey<unknown>(key('deletedTasks'), []);
  if (Array.isArray(bin) && bin.length > 0) {
    writeKey(
      key('deletedTasks'),
      bin.map((item: Partial<DeletedTask>) =>
        item && item.task ? { ...item, task: withColorName(item.task) } : item,
      ),
    );
  }
}

/** The same task with its colour as a name (unchanged if it already is one). */
function withColorName<T extends { color?: unknown }>(task: T): T {
  return task && !isTaskColor(task.color) ? { ...task, color: toTaskColor(task.color) } : task;
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

/** Returns saved settings, filling in defaults for anything missing. */
export async function getSettings(): Promise<Settings> {
  const saved = readKey<Partial<Settings>>(key('settings'), {});
  const settings = { ...DEFAULT_SETTINGS, ...saved };
  // A damaged or hand-edited value falls back to the default instead of breaking the colours.
  if (settings.theme !== 'pastel' && settings.theme !== 'vibrant') settings.theme = 'pastel';
  if (typeof settings.stickyNoteLook !== 'boolean') settings.stickyNoteLook = false;
  return settings;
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
  // Safety nets: a task without a priority (e.g. from an old backup) counts as Medium,
  // and a colour that isn't a name yet becomes one.
  return (tasks as Task[]).map((t) =>
    withColorName(t.priority ? t : { ...t, priority: 'medium' as const }),
  );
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
// Recently deleted (the bin). Deleting a task moves it here instead of erasing it.
// ---------------------------------------------------------------------------

function readBin(): DeletedTask[] {
  const bin = readKey<unknown>(key('deletedTasks'), []);
  if (!Array.isArray(bin)) return [];
  return (bin as DeletedTask[])
    .filter((item) => item && item.task && typeof item.task.id === 'string')
    .map((item) =>
      isTaskColor(item.task.color) ? item : { ...item, task: withColorName(item.task) },
    );
}

/** Every task in "Recently deleted". */
export async function getDeletedTasks(): Promise<DeletedTask[]> {
  return readBin();
}

/** Moves a task from the task list into the bin. Returns the bin entry (null if not found). */
export async function moveTaskToBin(id: Id, deletedAt: Timestamp): Promise<DeletedTask | null> {
  const task = readTasks().find((t) => t.id === id);
  if (!task) return null;
  const item: DeletedTask = { task, deletedAt };
  writeKey(key('deletedTasks'), [...readBin().filter((d) => d.task.id !== id), item]);
  await deleteTask(id);
  return item;
}

/** Moves a task from the bin back into the task list, exactly as it was. */
export async function restoreTaskFromBin(id: Id): Promise<Task | null> {
  const item = readBin().find((d) => d.task.id === id);
  if (!item) return null;
  await saveTask(item.task);
  writeKey(
    key('deletedTasks'),
    readBin().filter((d) => d.task.id !== id),
  );
  return item.task;
}

/** Removes tasks from the bin for good ("Delete forever", "Empty bin", after 30 days). */
export async function deleteFromBinForever(ids: Id[]): Promise<void> {
  if (ids.length === 0) return;
  const gone = new Set(ids);
  writeKey(
    key('deletedTasks'),
    readBin().filter((d) => !gone.has(d.task.id)),
  );
}

// ---------------------------------------------------------------------------
// Habits (kept separate from tasks) and their ticks ("habit X was done on day Y")
// ---------------------------------------------------------------------------

function readHabits(): Habit[] {
  const habits = readKey<unknown>(key('habits'), []);
  if (!Array.isArray(habits)) return [];
  // Safety net: a habit without a colour (e.g. from an old backup) gets one.
  return withHabitColors((habits as Habit[]).filter((h) => h && typeof h.id === 'string'));
}

function readHabitLogs(): HabitLog[] {
  const logs = readKey<unknown>(key('habitLogs'), []);
  if (!Array.isArray(logs)) return [];
  return (logs as HabitLog[]).filter(
    (l) => l && typeof l.habitId === 'string' && typeof l.date === 'string',
  );
}

export async function getHabits(): Promise<Habit[]> {
  return readHabits();
}

/** Adds a new habit, or replaces the saved habit with the same id. */
export async function saveHabit(habit: Habit): Promise<void> {
  writeKey(key('habits'), [...readHabits().filter((h) => h.id !== habit.id), habit]);
}

/** Deletes a habit AND all its ticks (the app warns the user first). */
export async function deleteHabit(id: Id): Promise<void> {
  writeKey(
    key('habits'),
    readHabits().filter((h) => h.id !== id),
  );
  writeKey(
    key('habitLogs'),
    readHabitLogs().filter((l) => l.habitId !== id),
  );
}

/**
 * Habit ticks. With `from` and `to` (both included), only those days;
 * without them, every tick (needed for streaks, which can go back a long way).
 */
export async function getHabitLogs(from?: LocalDate, to?: LocalDate): Promise<HabitLog[]> {
  const all = readHabitLogs();
  if (!from || !to) return all;
  return all.filter((l) => l.date >= from && l.date <= to);
}

/** Ticks (done = true) or unticks (done = false) a habit for one day. */
export async function setHabitDone(
  habitId: Id,
  date: LocalDate,
  done: boolean,
  tickedAt: Timestamp,
): Promise<void> {
  const others = readHabitLogs().filter((l) => !(l.habitId === habitId && l.date === date));
  writeKey(key('habitLogs'), done ? [...others, { habitId, date, tickedAt }] : others);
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

// ---------------------------------------------------------------------------
// Backup: export everything, import (replace) everything
// ---------------------------------------------------------------------------

/** Names like "tasks" or "habitLogs" — anything else in a backup file is ignored. */
const SAFE_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** The names of all saved FocusFlow items for the current mode (real or test). */
function savedNames(): string[] {
  const names: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const fullKey = localStorage.key(i);
    if (fullKey?.startsWith(prefix())) names.push(fullKey.slice(prefix().length));
  }
  return names;
}

/**
 * Collects EVERY saved FocusFlow item (tasks, settings, user, classifier, sessions,
 * timer — and anything added later) into one backup object.
 * Real data only: test-mode ("?today=") data uses other keys and is never included.
 */
export async function exportBackup(now: Timestamp): Promise<BackupFile> {
  const data: Record<string, unknown> = {};
  for (const name of savedNames()) {
    if (NOT_BACKED_UP.has(name)) continue;
    const raw = localStorage.getItem(prefix() + name);
    if (raw === null) continue;
    try {
      data[name] = JSON.parse(raw);
    } catch {
      console.warn(`FocusFlow: skipped damaged "${name}" while making a backup.`);
    }
  }
  return {
    app: 'focusflow',
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now,
    exportedAtText: new Date(now).toISOString(),
    data,
  };
}

/**
 * Replaces ALL current data with the backup (check it first with parseBackup).
 * Older backups are upgraded to the current data version afterwards.
 */
export async function importBackup(backup: BackupFile): Promise<void> {
  // 1. Remove the current data (but keep this browser's backup notes).
  for (const name of savedNames()) {
    if (name === 'schemaVersion' || !NOT_BACKED_UP.has(name)) {
      localStorage.removeItem(prefix() + name);
    }
  }
  // 2. Write everything from the backup.
  for (const [name, value] of Object.entries(backup.data)) {
    if (SAFE_NAME.test(name) && !NOT_BACKED_UP.has(name)) writeKey(prefix() + name, value);
  }
  writeKey(key('schemaVersion'), backup.schemaVersion);
  // 3. Upgrade older backups (e.g. tasks without a priority).
  await initStorage();
}

/** When the last backup (manual or auto) succeeded, or null if never. */
export async function getLastBackupAt(): Promise<Timestamp | null> {
  const value = readKey<unknown>(key('lastBackupAt'), null);
  return typeof value === 'number' ? value : null;
}

export async function saveLastBackupAt(time: Timestamp): Promise<void> {
  writeKey(key('lastBackupAt'), time);
}

/** The backup reminder stays hidden until this moment ("Dismiss"), or null. */
export async function getBackupReminderHiddenUntil(): Promise<Timestamp | null> {
  const value = readKey<unknown>(key('backupReminderHiddenUntil'), null);
  return typeof value === 'number' ? value : null;
}

export async function saveBackupReminderHiddenUntil(time: Timestamp): Promise<void> {
  writeKey(key('backupReminderHiddenUntil'), time);
}

/**
 * The "Protect your tasks" popup's memory (Later / Don't ask again).
 * Test mode reads its own copy if it has one, otherwise the real one — so a pretend date can
 * test the 7-day "Later" rule without ever changing the real choice.
 */
export async function getAutoBackupNudge(): Promise<AutoBackupNudge> {
  const own = readKey<Partial<AutoBackupNudge> | null>(key('autoBackupNudge'), null);
  const saved = own ?? readKey<Partial<AutoBackupNudge> | null>('focusflow:autoBackupNudge', null);
  return {
    laterUntil: typeof saved?.laterUntil === 'number' ? saved.laterUntil : null,
    neverAsk: saved?.neverAsk === true,
  };
}

export async function saveAutoBackupNudge(nudge: AutoBackupNudge): Promise<void> {
  writeKey(key('autoBackupNudge'), nudge);
}

// ---------------------------------------------------------------------------
// Auto-backup file "handle" (Chrome/Edge only)
// A handle is the browser's remembered link to the file the user picked. It can't be put in
// localStorage, so it is kept in IndexedDB (another storage area built into the browser).
// ---------------------------------------------------------------------------

const HANDLE_DB = 'focusflow';
const HANDLE_STORE = 'handles';
const HANDLE_KEY = 'autoBackup';

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(HANDLE_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(HANDLE_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Runs one read or write on the handle store. */
async function withHandleStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  const db = await openHandleDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(HANDLE_STORE, mode).objectStore(HANDLE_STORE));
      request.onsuccess = () => resolve(request.result as T);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

/** The file auto-backup writes to, or null if auto-backup is off. */
export async function getAutoBackupHandle(): Promise<FileSystemFileHandle | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const handle = await withHandleStore<unknown>('readonly', (s) => s.get(HANDLE_KEY));
    return handle instanceof FileSystemFileHandle ? handle : null;
  } catch {
    return null;
  }
}

/** Remembers the auto-backup file; pass null to forget it (auto-backup off). */
export async function saveAutoBackupHandle(handle: FileSystemFileHandle | null): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  await withHandleStore('readwrite', (s) =>
    handle ? s.put(handle, HANDLE_KEY) : s.delete(HANDLE_KEY),
  );
}
