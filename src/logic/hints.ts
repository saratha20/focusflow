// When to show the "Click a task to pick it…" hint under the board (owner's review of the
// Board layout update): only while you're still new to the timer. It will move into a help
// page later.
import type { ActiveTimer, Session } from '../types';

/** After this many timer uses the hint is hidden. */
export const HINT_TIMER_USES = 3;

/**
 * True while the timer has been used fewer than 3 times. Each saved work session counts as one
 * use, and a timer that is running or paused right now counts as one more. (Reads saved
 * sessions only; nothing new is stored.)
 */
export function showBoardHint(sessions: Session[], activeTimer: ActiveTimer | null): boolean {
  const uses = sessions.length + (activeTimer ? 1 : 0);
  return uses < HINT_TIMER_USES;
}
