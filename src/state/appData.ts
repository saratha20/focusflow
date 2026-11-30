import { createContext } from 'react';
import type { HabitDraft } from '../logic/habits';
import type {
  ActiveTimer,
  ClassifierMemory,
  DeletedTask,
  Habit,
  HabitLog,
  Id,
  LocalDate,
  Session,
  Settings,
  Task,
  User,
} from '../types';

/** Everything the app has loaded from storage, plus the basic actions that change it. */
export interface AppData {
  user: User | null;
  settings: Settings;
  /** Today's date. Changes by itself at midnight (and rollover runs). */
  today: LocalDate;
  /** Active and completed tasks (deleted ones are only in `deletedTasks`). */
  tasks: Task[];
  /** "Recently deleted" (kept for 30 days). */
  deletedTasks: DeletedTask[];
  classifierMemory: ClassifierMemory;
  /** Every saved work session (oldest first). */
  sessions: Session[];
  /** The focus timer that is running or paused, or null. */
  activeTimer: ActiveTimer | null;
  /** Habits (kept separate from tasks). */
  habits: Habit[];
  /** Every habit tick ("habit X was done on day Y"). */
  habitLogs: HabitLog[];
  /** Saves the name (and any starting habits) from the welcome screen. */
  completeOnboarding: (name: string, startingHabits?: HabitDraft[]) => Promise<void>;
  /** Adds a habit, or replaces the one with the same id. */
  putHabit: (habit: Habit) => Promise<void>;
  /** Deletes a habit and all its ticks. */
  removeHabit: (id: Id) => Promise<void>;
  /** Ticks (done = true) or unticks a habit for one day. */
  setHabitDone: (habitId: Id, day: LocalDate, done: boolean) => Promise<void>;
  updateSettings: (changes: Partial<Settings>) => Promise<void>;
  /** Adds or replaces tasks (matched by id) on screen and in storage. */
  putTasks: (changed: Task[]) => Promise<void>;
  /** Moves a task (with its sub-tasks) to "Recently deleted". */
  removeTask: (id: Id) => Promise<void>;
  /** Puts a task from "Recently deleted" back, exactly as it was (rollover then applies). */
  restoreDeletedTask: (id: Id) => Promise<void>;
  /** Removes tasks from "Recently deleted" for good. */
  deleteForever: (ids: Id[]) => Promise<void>;
  setClassifierMemory: (memory: ClassifierMemory) => Promise<void>;
  /** Saves one finished stretch of focused work. */
  addSession: (session: Session) => Promise<void>;
  /** Saves the timer (null = stopped). */
  setActiveTimer: (timer: ActiveTimer | null) => Promise<void>;
  /** Loads everything again from storage (after "Import backup" replaced the data). */
  reloadData: () => Promise<void>;
}

export const AppDataContext = createContext<AppData | null>(null);
