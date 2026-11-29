import { createContext } from 'react';
import type {
  ActiveTimer,
  ClassifierMemory,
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
  tasks: Task[];
  classifierMemory: ClassifierMemory;
  /** Every saved work session (oldest first). */
  sessions: Session[];
  /** The focus timer that is running or paused, or null. */
  activeTimer: ActiveTimer | null;
  /** Saves the name from the welcome screen. */
  completeOnboarding: (name: string) => Promise<void>;
  updateSettings: (changes: Partial<Settings>) => Promise<void>;
  /** Adds or replaces tasks (matched by id) on screen and in storage. */
  putTasks: (changed: Task[]) => Promise<void>;
  /** Deletes a task (and its sub-tasks, which live inside it) on screen and in storage. */
  removeTask: (id: Id) => Promise<void>;
  setClassifierMemory: (memory: ClassifierMemory) => Promise<void>;
  /** Saves one finished stretch of focused work. */
  addSession: (session: Session) => Promise<void>;
  /** Saves the timer (null = stopped). */
  setActiveTimer: (timer: ActiveTimer | null) => Promise<void>;
  /** Loads everything again from storage (after "Import backup" replaced the data). */
  reloadData: () => Promise<void>;
}

export const AppDataContext = createContext<AppData | null>(null);
