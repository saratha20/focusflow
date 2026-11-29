import { createContext } from 'react';
import type { Settings, User } from '../types';

/** Everything the app has loaded from storage, plus the actions that change it. */
export interface AppData {
  user: User | null;
  settings: Settings;
  /** Saves the name from the welcome screen. */
  completeOnboarding: (name: string) => Promise<void>;
  updateSettings: (changes: Partial<Settings>) => Promise<void>;
}

export const AppDataContext = createContext<AppData | null>(null);
