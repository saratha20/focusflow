import { useEffect, useState } from 'react';
import { nowMs } from '../logic/dates';

/** The current time, refreshed every second while `ticking` is true (for the timer clock). */
export function useNow(ticking: boolean): number {
  const [now, setNow] = useState(nowMs);
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => setNow(nowMs()), 1000);
    return () => window.clearInterval(id);
  }, [ticking]);
  return now;
}
