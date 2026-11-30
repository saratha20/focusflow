// Which task is picked for the timer bar (owner's Board layout update: one Start button).
// Only kept in memory: after a refresh a running/paused timer shows its own task again.
import { useState } from 'react';
import { checkSelection, sameSelection } from '../logic/selection';
import type { ActiveTimer, LocalDate, Task, TimerSelection } from '../types';

export function useTaskSelection(tasks: Task[], today: LocalDate, activeTimer: ActiveTimer | null) {
  const [picked, setPicked] = useState<TimerSelection | null>(null);

  // Clear the pick when its task is completed, deleted or moved off today (or fall back to the
  // whole task when its sub-task is ticked). Done while drawing, the React way to "adjust state
  // when data changes", so an Undo later doesn't bring an old highlight back.
  const checked = checkSelection(picked, tasks, today);
  if (!sameSelection(checked, picked)) setPicked(checked);

  // While a timer exists, its task is the selected one (the bar shows it, the card is ringed).
  const selected: TimerSelection | null = activeTimer
    ? { taskId: activeTimer.taskId, subTaskId: activeTimer.subTaskId }
    : checked;

  return { selected, setPicked };
}
