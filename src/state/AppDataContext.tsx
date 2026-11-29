// Loads everything from storage once when the app starts, keeps it in React state,
// and shares it with every component. Changes update the screen AND call storage.ts.
// It also keeps track of "today" and runs rollover when the app opens and when a new day starts.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as storage from '../storage';
import { nowMs, todayLocal } from '../logic/dates';
import { rollover } from '../logic/rollover';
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
import { AppDataContext, type AppData } from './appData';

interface Loaded {
  user: User | null;
  settings: Settings;
  tasks: Task[];
  classifierMemory: ClassifierMemory;
  sessions: Session[];
  activeTimer: ActiveTimer | null;
}

/** Replaces tasks with the same id, and adds new ones at the end. */
function mergeTasks(current: Task[], changed: Task[]): Task[] {
  const byId = new Map(current.map((t) => [t.id, t]));
  for (const task of changed) byId.set(task.id, task);
  return [...byId.values()];
}

/** Runs rollover for `day`, saves the tasks it moved, and returns the full updated list. */
async function rollTasksTo(tasks: Task[], day: LocalDate): Promise<Task[]> {
  const moved = rollover(tasks, day);
  if (moved.length === 0) return tasks;
  await storage.saveTasks(moved);
  return mergeTasks(tasks, moved);
}

/** Reads everything from storage, and runs rollover for `today`. */
async function loadEverything(today: LocalDate): Promise<Loaded> {
  const [user, settings, savedTasks, classifierMemory, sessions, activeTimer] = await Promise.all([
    storage.getUser(),
    storage.getSettings(),
    storage.getTasks(),
    storage.getClassifierMemory(),
    storage.getSessions(),
    storage.getActiveTimer(),
  ]);
  // Rollover on opening the app: unfinished tasks from earlier days move to today.
  const tasks = await rollTasksTo(savedTasks, today);
  return { user, settings, tasks, classifierMemory, sessions, activeTimer };
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [today, setToday] = useState<LocalDate>(todayLocal);
  // Refs hold the latest values for the "has the day changed?" check below.
  const todayRef = useRef(today);
  const tasksRef = useRef<Task[]>([]);
  useEffect(() => {
    tasksRef.current = loaded?.tasks ?? [];
  }, [loaded]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await storage.initStorage();
      const data = await loadEverything(todayRef.current);
      if (!cancelled) setLoaded(data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const reloadData = useCallback(async () => {
    setLoaded(await loadEverything(todayLocal()));
  }, []);

  // If the app stays open past midnight (or the laptop wakes up the next morning),
  // switch to the new day and run rollover again. Checked when the tab comes back into
  // view, when the window gets focus, and once a minute.
  useEffect(() => {
    async function checkForNewDay() {
      const now = todayLocal();
      if (now === todayRef.current) return;
      todayRef.current = now;
      setToday(now);
      const tasks = await rollTasksTo(tasksRef.current, now);
      setLoaded((prev) => (prev ? { ...prev, tasks } : prev));
    }
    document.addEventListener('visibilitychange', checkForNewDay);
    window.addEventListener('focus', checkForNewDay);
    const timer = window.setInterval(checkForNewDay, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', checkForNewDay);
      window.removeEventListener('focus', checkForNewDay);
      window.clearInterval(timer);
    };
  }, []);

  // "prev ? … : prev" just means: only change things once the data has loaded.
  const completeOnboarding = useCallback(async (name: string) => {
    const user: User = { name: name.trim(), onboardedAt: nowMs() };
    await storage.saveUser(user);
    setLoaded((prev) => (prev ? { ...prev, user } : prev));
  }, []);

  const updateSettings = useCallback(
    async (changes: Partial<Settings>) => {
      if (!loaded) return;
      const settings = { ...loaded.settings, ...changes };
      await storage.saveSettings(settings);
      setLoaded((prev) => (prev ? { ...prev, settings } : prev));
    },
    [loaded],
  );

  const putTasks = useCallback(async (changed: Task[]) => {
    await storage.saveTasks(changed);
    setLoaded((prev) => (prev ? { ...prev, tasks: mergeTasks(prev.tasks, changed) } : prev));
  }, []);

  const removeTask = useCallback(
    async (id: Id) => {
      await storage.deleteTask(id);
      // If the deleted task was being timed, the timer goes too. (Its past sessions are kept.)
      const timerWasOnIt = loaded?.activeTimer?.taskId === id;
      if (timerWasOnIt) await storage.saveActiveTimer(null);
      setLoaded((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.filter((t) => t.id !== id),
              activeTimer: timerWasOnIt ? null : prev.activeTimer,
            }
          : prev,
      );
    },
    [loaded],
  );

  const addSession = useCallback(async (session: Session) => {
    await storage.addSession(session);
    setLoaded((prev) => (prev ? { ...prev, sessions: [...prev.sessions, session] } : prev));
  }, []);

  const setActiveTimer = useCallback(async (activeTimer: ActiveTimer | null) => {
    await storage.saveActiveTimer(activeTimer);
    setLoaded((prev) => (prev ? { ...prev, activeTimer } : prev));
  }, []);

  const setClassifierMemory = useCallback(async (classifierMemory: ClassifierMemory) => {
    await storage.saveClassifierMemory(classifierMemory);
    setLoaded((prev) => (prev ? { ...prev, classifierMemory } : prev));
  }, []);

  const value = useMemo<AppData | null>(
    () =>
      loaded
        ? {
            ...loaded,
            today,
            completeOnboarding,
            updateSettings,
            putTasks,
            removeTask,
            setClassifierMemory,
            addSession,
            setActiveTimer,
            reloadData,
          }
        : null,
    [
      loaded,
      today,
      completeOnboarding,
      updateSettings,
      putTasks,
      removeTask,
      setClassifierMemory,
      addSession,
      setActiveTimer,
      reloadData,
    ],
  );

  // Storage is instant today, so this blank moment is too short to notice.
  if (!value) return null;
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
