// ▶ on a sub-task in Task details: close the popup (so the timer bar can be seen) and start the
// timer the same way Start on a card does. With unsaved changes, ask Save / Discard / Cancel first.
import { useState } from 'react';
import { useTimerFlow } from '../../state/useTimerFlow';
import type { Id } from '../../types';

interface Options {
  taskId: Id;
  isDirty: boolean;
  /** Saves the popup's changes; false if something needs fixing first. */
  saveEdits: () => Promise<boolean>;
  onClose: () => void;
}

export function useSubTaskStart({ taskId, isDirty, saveEdits, onClose }: Options) {
  const { requestStart } = useTimerFlow();
  /** The sub-task waiting for the Save / Discard / Cancel answer. */
  const [waiting, setWaiting] = useState<Id | null>(null);

  function closeAndStart(subTaskId: Id) {
    setWaiting(null);
    onClose();
    requestStart(taskId, subTaskId); // asks "Switch tasks?" if another timer is running
  }

  return {
    asking: waiting !== null,
    start: (subTaskId: Id) => (isDirty ? setWaiting(subTaskId) : closeAndStart(subTaskId)),
    save: async () => {
      if (waiting === null) return;
      if (await saveEdits()) closeAndStart(waiting);
      else setWaiting(null); // back to the form, which shows what to fix
    },
    discard: () => waiting !== null && closeAndStart(waiting),
    cancel: () => setWaiting(null),
  };
}
