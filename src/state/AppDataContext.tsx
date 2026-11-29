// Loads everything from storage once when the app starts, keeps it in React state,
// and shares it with every component. Changes update the screen AND call storage.ts.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as storage from '../storage';
import { nowMs } from '../logic/dates';
import type { Settings, User } from '../types';
import { AppDataContext, type AppData } from './appData';

interface Loaded {
  user: User | null;
  settings: Settings;
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await storage.initStorage();
      const [user, settings] = await Promise.all([storage.getUser(), storage.getSettings()]);
      if (!cancelled) setLoaded({ user, settings });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const completeOnboarding = useCallback(async (name: string) => {
    const user: User = { name: name.trim(), onboardedAt: nowMs() };
    await storage.saveUser(user);
    setLoaded((prev) => (prev ? { ...prev, user } : prev));
  }, []);

  const updateSettings = useCallback(
    async (changes: Partial<Settings>) => {
      if (!loaded) return;
      const settings = { ...loaded.settings, ...changes };
      setLoaded({ ...loaded, settings });
      await storage.saveSettings(settings);
    },
    [loaded],
  );

  const value = useMemo<AppData | null>(
    () => (loaded ? { ...loaded, completeOnboarding, updateSettings } : null),
    [loaded, completeOnboarding, updateSettings],
  );

  // Storage is instant today, so this blank moment is too short to notice.
  if (!value) return null;
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
