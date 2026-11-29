import { createContext } from 'react';
import type { Id } from '../types';

/**
 * The timer "journey" that involves questions and celebrations:
 * Start (maybe "Switch tasks?") → Stop → "Did you complete this task?" → celebration.
 * Any component can use it with useTimerFlow().
 */
export interface TimerFlow {
  /** Start (or resume) the timer on a task or sub-task. Asks first if another task is being timed. */
  requestStart: (taskId: Id, subTaskId: Id | null) => void;
  /** Stop the timer and ask "Did you complete this task?". */
  requestStop: () => void;
  /** Mark a task complete (stopping its timer if needed) and celebrate. */
  completeWithCelebration: (taskId: Id) => Promise<void>;
}

export const TimerFlowContext = createContext<TimerFlow | null>(null);
