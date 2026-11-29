import { useCallback } from 'react';
import { playSound, type SoundName } from '../sound/sounds';
import { useAppData } from './useAppData';

/** Returns a function that plays a sound with the user's sound settings (on/off, volume, theme). */
export function useSound() {
  const { settings } = useAppData();
  return useCallback((name: SoundName) => playSound(name, settings), [settings]);
}
