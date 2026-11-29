// Ticking sub-tasks in the Task details popup: saved straight away, a little "pop" sound,
// and ticking the last one asks whether the whole task is done.
import { useState } from 'react';
import { allSubTasksDone, setSubTaskDone } from '../../logic/tasks';
import { useSound } from '../../state/useSound';
import { useTasks } from '../../state/useTasks';
import type { Task } from '../../types';

export function useSubTaskTicks(task: Task) {
  const { tickSubTask } = useTasks();
  const play = useSound();
  const [askComplete, setAskComplete] = useState(false);

  async function tick(subTaskId: string, done: boolean) {
    await tickSubTask(task.id, subTaskId, done);
    if (!done) return;
    play('pop');
    if (allSubTasksDone(setSubTaskDone(task, subTaskId, true, 0))) setAskComplete(true);
  }

  return { tick, askComplete, closeAskComplete: () => setAskComplete(false) };
}
