// Loads everything from storage once when the app starts, keeps it in React state,
// and shares it with every component. Changes update the screen AND call storage.ts.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as storage from '../storage';
import { nowMs } from '../logic/dates';
import type { ClassifierMemory, Id, Settings, Task, User } from '../types';
import { AppDataContext, type AppData } from './appData';

interface Loaded {
  user: User | null;
  settings: Settings;
  tasks: Task[];
  classifierMemory: ClassifierMemory;
}

/** Replaces tasks with the same id, and adds new ones at the end. */
function mergeTasks(current: Task[], changed: Task[]): Task[] {
  const byId = new Map(current.map((t) => [t.id, t]));
  for (const task of changed) byId.set(task.id, task);
  return [...byId.values()];
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await storage.initStorage();
      const [user, settings, tasks, classifierMemory] = await Promise.all([
        storage.getUser(),
        storage.getSettings(),
        storage.getTasks(),
        storage.getClassifierMemory(),
      ]);
      if (!cancelled) setLoaded({ user, settings, tasks, classifierMemory });
    })();
    return () => {
      cancelled = true;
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

  const removeTask = useCallback(async (id: Id) => {
    await storage.deleteTask(id);
    setLoaded((prev) => (prev ? { ...prev, tasks: prev.tasks.filter((t) => t.id !== id) } : prev));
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
            completeOnboarding,
            updateSettings,
            putTasks,
            removeTask,
            setClassifierMemory,
          }
        : null,
    [loaded, completeOnboarding, updateSettings, putTasks, removeTask, setClassifierMemory],
  );

  // Storage is instant today, so this blank moment is too short to notice.
  if (!value) return null;
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
