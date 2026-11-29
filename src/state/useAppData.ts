import { useContext } from 'react';
import { AppDataContext, type AppData } from './appData';

/** Gives any component access to the app's data. Must be used inside <AppDataProvider>. */
export function useAppData(): AppData {
  const data = useContext(AppDataContext);
  if (!data) throw new Error('useAppData must be used inside <AppDataProvider>');
  return data;
}
