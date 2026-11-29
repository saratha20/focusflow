import { useContext } from 'react';
import { TimerFlowContext, type TimerFlow } from './timerFlow';

/** Start/stop with questions and celebrations. Must be used inside <TimerFlowProvider>. */
export function useTimerFlow(): TimerFlow {
  const flow = useContext(TimerFlowContext);
  if (!flow) throw new Error('useTimerFlow must be used inside <TimerFlowProvider>');
  return flow;
}
