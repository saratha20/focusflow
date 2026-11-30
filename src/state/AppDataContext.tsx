// Loads everything from storage once when the app starts, keeps it in React state,
// and shares it with every component. Changes update the screen AND call storage.ts.
// It also keeps track of "today" and runs rollover when the app opens and when a new day starts.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as storage from '../storage';
import { nowMs, todayLocal } from '../logic/dates';
import type {
  ActiveTimer,
  ClassifierMemory,
  Habit,
  LocalDate,
  Session,
  Settings,
  Task,
  User,
} from '../types';
import { AppDataContext, type AppData } from './appData';
import { loadEverything, mergeTasks, rollTasksTo, type Loaded } from './loadAppData';
import { useBinActions } from './useBinActions';
import { useHabitActions } from './useHabitActions';
import { createHabit, type HabitDraft } from '../logic/habits';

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
  const completeOnboarding = useCallback(
    async (name: string, startingHabits: HabitDraft[] = []) => {
      const now = nowMs();
      // Starting habits from the welcome screen are saved first, so the board opens with them.
      const habits: Habit[] = [];
      for (const draft of startingHabits) {
        const habit = createHabit(draft, { now, existing: habits });
        await storage.saveHabit(habit);
        habits.push(habit);
      }
      const user: User = { name: name.trim(), onboardedAt: now };
      await storage.saveUser(user);
      setLoaded((prev) => (prev ? { ...prev, user, habits: [...prev.habits, ...habits] } : prev));
    },
    [],
  );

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

  const { removeTask, restoreDeletedTask, deleteForever } = useBinActions(
    setLoaded,
    loaded?.activeTimer?.taskId ?? null,
  );

  const { putHabit, removeHabit, setHabitDone } = useHabitActions(setLoaded);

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
            restoreDeletedTask,
            deleteForever,
            setClassifierMemory,
            addSession,
            setActiveTimer,
            reloadData,
            putHabit,
            removeHabit,
            setHabitDone,
          }
        : null,
    [
      loaded,
      today,
      completeOnboarding,
      updateSettings,
      putTasks,
      removeTask,
      restoreDeletedTask,
      deleteForever,
      setClassifierMemory,
      addSession,
      setActiveTimer,
      reloadData,
      putHabit,
      removeHabit,
      setHabitDone,
    ],
  );

  // Storage is instant today, so this blank moment is too short to notice.
  if (!value) return null;
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
