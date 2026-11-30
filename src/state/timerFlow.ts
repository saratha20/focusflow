import { createContext } from 'react';
import type { Id, TimerSelection } from '../types';

/**
 * The timer "journey" that involves questions and celebrations:
 * pick a task → Start → Stop → "Did you complete this task?" → celebration.
 * Any component can use it with useTimerFlow().
 */
export interface TimerFlow {
  /**
   * The task (or sub-task) shown on the timer bar: the one being timed, otherwise the one the
   * user picked. null = nothing picked ("Pick a task").
   */
  selected: TimerSelection | null;
  /**
   * Pick a task (or one of its sub-tasks) for the timer bar. If a timer is on ANOTHER task,
   * asks "Switch to …? The current timer will stop." first.
   */
  select: (taskId: Id, subTaskId: Id | null) => void;
  /** Start the timer on the selected task / sub-task (the timer bar's Start button). */
  startSelected: () => void;
  /** Stop the timer and ask "Did you complete this task?". */
  requestStop: () => void;
  /** Mark a task complete (stopping its timer if needed) and celebrate. */
  completeWithCelebration: (taskId: Id) => Promise<void>;
}

export const TimerFlowContext = createContext<TimerFlow | null>(null);
