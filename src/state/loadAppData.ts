// Loading the app's data from storage (used by AppDataProvider on start and after a restore).
import * as storage from '../storage';
import { expiredBinIds } from '../logic/bin';
import { rollover } from '../logic/rollover';
import type {
  ActiveTimer,
  ClassifierMemory,
  DeletedTask,
  Habit,
  HabitLog,
  LocalDate,
  Session,
  Settings,
  Task,
  User,
} from '../types';

export interface Loaded {
  user: User | null;
  settings: Settings;
  /** Active and completed tasks. Deleted tasks are NOT here, so no screen or rule sees them. */
  tasks: Task[];
  /** "Recently deleted". */
  deletedTasks: DeletedTask[];
  classifierMemory: ClassifierMemory;
  sessions: Session[];
  activeTimer: ActiveTimer | null;
  habits: Habit[];
  /** Every habit tick ever (streaks can go back a long way). */
  habitLogs: HabitLog[];
}

/** Replaces tasks with the same id, and adds new ones at the end. */
export function mergeTasks(current: Task[], changed: Task[]): Task[] {
  const byId = new Map(current.map((t) => [t.id, t]));
  for (const task of changed) byId.set(task.id, task);
  return [...byId.values()];
}

/** Runs rollover for `day`, saves the tasks it moved, and returns the full updated list. */
export async function rollTasksTo(tasks: Task[], day: LocalDate): Promise<Task[]> {
  const moved = rollover(tasks, day);
  if (moved.length === 0) return tasks;
  await storage.saveTasks(moved);
  return mergeTasks(tasks, moved);
}

/** Removes bin entries that are 30+ days old, and returns what is left. */
async function emptyOldBinEntries(bin: DeletedTask[], today: LocalDate): Promise<DeletedTask[]> {
  const expired = expiredBinIds(bin, today);
  if (expired.length === 0) return bin;
  await storage.deleteFromBinForever(expired);
  return bin.filter((item) => !expired.includes(item.task.id));
}

/** Reads everything from storage, runs rollover for `today` and clears out the old bin entries. */
export async function loadEverything(today: LocalDate): Promise<Loaded> {
  const [
    user,
    settings,
    savedTasks,
    bin,
    classifierMemory,
    sessions,
    activeTimer,
    habits,
    habitLogs,
  ] = await Promise.all([
    storage.getUser(),
    storage.getSettings(),
    storage.getTasks(),
    storage.getDeletedTasks(),
    storage.getClassifierMemory(),
    storage.getSessions(),
    storage.getActiveTimer(),
    storage.getHabits(),
    storage.getHabitLogs(),
  ]);
  // Rollover on opening the app: unfinished tasks from earlier days move to today.
  const tasks = await rollTasksTo(savedTasks, today);
  const deletedTasks = await emptyOldBinEntries(bin, today);
  return {
    user,
    settings,
    tasks,
    deletedTasks,
    classifierMemory,
    sessions,
    activeTimer,
    habits,
    habitLogs,
  };
}
