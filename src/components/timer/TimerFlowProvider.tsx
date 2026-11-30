// Runs the timer "journey": pick a task (asking "Switch to …?" if another task is being timed),
// Start, Stop → "Did you complete this task?" → celebration (or "All sub-tasks done?" for
// sub-tasks). It keeps track of the picked task and which question is showing;
// TimerFlowDialogs draws the question.
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { dayStats, finishedTheDay } from '../../logic/allDone';
import { nowMs } from '../../logic/dates';
import { allSubTasksDone, completeTask, restoreTask, setSubTaskDone } from '../../logic/tasks';
import { clickTaskAction } from '../../logic/selection';
import { formatDuration, timeSpentMs } from '../../logic/timer';
import { TimerFlowContext, type TimerFlow } from '../../state/timerFlow';
import { useAppData } from '../../state/useAppData';
import { useSound } from '../../state/useSound';
import { useTaskSelection } from '../../state/useTaskSelection';
import { useTimer } from '../../state/useTimer';
import type { Id, TimerSelection } from '../../types';
import { TimerFlowDialogs, type FlowStep } from './TimerFlowDialogs';

export function TimerFlowProvider({ children }: { children: ReactNode }) {
  const { tasks, sessions, today, putTasks } = useAppData();
  const timer = useTimer();
  const { activeTimer } = timer;
  const play = useSound();
  const [step, setStep] = useState<FlowStep>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const { selected, setPicked } = useTaskSelection(tasks, today, activeTimer);

  const select = useCallback(
    (taskId: Id, subTaskId: Id | null) => {
      const action = clickTaskAction(activeTimer, taskId);
      if (action === 'select') setPicked({ taskId, subTaskId });
      else if (action === 'askSwitch') setStep({ kind: 'switch', taskId });
    },
    [activeTimer, setPicked],
  );

  const startSelected = useCallback(() => {
    if (selected && !activeTimer) void timer.start(selected.taskId, selected.subTaskId);
  }, [selected, activeTimer, timer]);

  /**
   * Stop saves the time, then asks "Did you complete this task?".
   * `next` = what stays selected afterwards: the stopped task itself (so "Not yet" keeps it
   * picked), or the new task when switching.
   */
  const stopAndAsk = useCallback(
    async (next?: TimerSelection) => {
      const stopped = await timer.stop();
      if (!stopped) return;
      setPicked(next ?? { taskId: stopped.timer.taskId, subTaskId: stopped.timer.subTaskId });
      setStep({ kind: 'stop', ...stopped });
    },
    [timer, setPicked],
  );

  const completeWithCelebration = useCallback(
    async (taskId: Id) => {
      // If this task is being timed, stop the timer first so its last minutes are counted.
      let justSavedMs = 0;
      if (activeTimer?.taskId === taskId) {
        const stopped = await timer.stop();
        if (stopped?.session) justSavedMs = stopped.session.end - stopped.session.start;
      }
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      const now = nowMs();
      const completed = completeTask(task, now);
      await putTasks([completed]);
      const totalMs = timeSpentMs(sessions, taskId) + justSavedMs;
      const after = tasks.map((t) => (t.id === taskId ? completed : t));

      if (finishedTheDay(tasks, after, today)) {
        // That was the last card on today's board: the big all-done screen instead.
        play('fanfare');
        // `sessions` doesn't include the one saved just now, so add it to today's focused time.
        const stats = dayStats(after, sessions, today);
        setStep({
          kind: 'allDone',
          taskId,
          title: task.title,
          totalMs,
          tasksDone: stats.tasksDone,
          focusedMs: stats.focusedMs + justSavedMs,
        });
        return;
      }
      play('levelUp');
      setStep({ kind: 'celebrate', taskId, title: task.title, totalMs });
    },
    [activeTimer, timer, tasks, sessions, today, putTasks, play],
  );

  /** "Yes" to "Did you complete this sub-task?": tick it, small celebration, maybe ask about the task. */
  const finishSubTask = useCallback(
    async (taskId: Id, subTaskId: Id) => {
      const task = tasks.find((t) => t.id === taskId);
      const sub = task?.subTasks.find((s) => s.id === subTaskId);
      if (!task || !sub) return setStep(null);
      const updated = setSubTaskDone(task, subTaskId, true, nowMs());
      await putTasks([updated]);
      play('pop');
      const spent = timeSpentMs(sessions, taskId, subTaskId);
      setToast(`✓ '${sub.title}' done${spent >= 1000 ? ` in ${formatDuration(spent)}` : ''}!`);
      setStep(allSubTasksDone(updated) ? { kind: 'allSubsDone', taskId } : null);
    },
    [tasks, sessions, putTasks, play],
  );

  /** "Undo" on the celebration: the task goes back on today's list. */
  const undo = useCallback(
    async (taskId: Id) => {
      const task = tasks.find((t) => t.id === taskId);
      if (task) await putTasks([restoreTask(task, today)]);
      setStep(null);
      setToast('Restored to Today');
    },
    [tasks, today, putTasks],
  );

  const flow = useMemo<TimerFlow>(
    () => ({
      selected,
      select,
      startSelected,
      requestStop: () => void stopAndAsk(),
      completeWithCelebration,
    }),
    [selected, select, startSelected, stopAndAsk, completeWithCelebration],
  );

  return (
    <TimerFlowContext.Provider value={flow}>
      {children}
      <TimerFlowDialogs
        step={step}
        toast={toast}
        onToastDone={clearToast}
        onClose={() => setStep(null)}
        onSwitch={(taskId) => {
          // Switch = Stop exactly as the Stop button does (same question), then pick the new task.
          setStep(null);
          void stopAndAsk({ taskId, subTaskId: null });
        }}
        onTaskDone={(taskId) => void completeWithCelebration(taskId)}
        onSubTaskDone={(taskId, subTaskId) => void finishSubTask(taskId, subTaskId)}
        onUndo={(taskId) => void undo(taskId)}
      />
    </TimerFlowContext.Provider>
  );
}
