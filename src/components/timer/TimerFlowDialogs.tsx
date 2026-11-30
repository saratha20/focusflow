// Draws whichever timer question or celebration is showing right now.
import { useAppData } from '../../state/useAppData';
import type { StoppedTimer } from '../../state/useTimer';
import { workName } from '../../logic/timer';
import { displayName } from '../../logic/names';
import type { Id } from '../../types';
import { QuestionDialog } from '../common/QuestionDialog';
import { AllDoneScreen } from '../celebrations/AllDoneScreen';
import { AllSubTasksDoneDialog } from '../celebrations/AllSubTasksDoneDialog';
import { CelebrationPopup } from '../celebrations/CelebrationPopup';
import { Toast } from '../celebrations/Toast';
import { StopTimerDialog } from './StopTimerDialog';

export type FlowStep =
  | { kind: 'switch'; taskId: Id }
  | ({ kind: 'stop' } & StoppedTimer)
  | { kind: 'allSubsDone'; taskId: Id }
  | { kind: 'celebrate'; taskId: Id; title: string; totalMs: number }
  | {
      kind: 'allDone';
      taskId: Id;
      title: string;
      totalMs: number;
      tasksDone: number;
      focusedMs: number;
    }
  | null;

interface Props {
  step: FlowStep;
  toast: string | null;
  onToastDone: () => void;
  onClose: () => void;
  onSwitch: (taskId: Id) => void;
  onTaskDone: (taskId: Id) => void;
  onSubTaskDone: (taskId: Id, subTaskId: Id) => void;
  onUndo: (taskId: Id) => void;
}

export function TimerFlowDialogs(props: Props) {
  const { step, toast, onToastDone, onClose } = props;
  const { tasks, activeTimer, user } = useAppData();
  const find = (id: Id) => tasks.find((t) => t.id === id);

  return (
    <>
      {step?.kind === 'switch' && (
        <QuestionDialog
          title={`Switch to ${find(step.taskId)?.title ?? 'this task'}?`}
          icon="⏱️"
          yesLabel="Switch"
          noLabel="Cancel"
          onYes={() => props.onSwitch(step.taskId)}
          onNo={onClose}
        >
          <p>
            The current timer will stop. (You're timing{' '}
            <strong>
              '{workName(find(activeTimer?.taskId ?? ''), activeTimer?.subTaskId ?? null)}'
            </strong>
            ; the time so far is saved.)
          </p>
        </QuestionDialog>
      )}

      {step?.kind === 'stop' && (
        <StopTimerDialog
          name={workName(find(step.timer.taskId), step.timer.subTaskId)}
          isSubTask={step.timer.subTaskId !== null}
          runMs={step.runMs}
          onYes={() =>
            step.timer.subTaskId
              ? props.onSubTaskDone(step.timer.taskId, step.timer.subTaskId)
              : props.onTaskDone(step.timer.taskId)
          }
          onNotYet={onClose}
        />
      )}

      {step?.kind === 'allSubsDone' && (
        <AllSubTasksDoneDialog
          taskTitle={find(step.taskId)?.title ?? ''}
          onYes={() => props.onTaskDone(step.taskId)}
          onNo={onClose}
        />
      )}

      {step?.kind === 'celebrate' && (
        <CelebrationPopup
          title={step.title}
          totalMs={step.totalMs}
          userName={displayName(user?.name ?? '')}
          onUndo={() => props.onUndo(step.taskId)}
          onClose={onClose}
        />
      )}

      {step?.kind === 'allDone' && (
        <AllDoneScreen
          title={step.title}
          totalMs={step.totalMs}
          tasksDone={step.tasksDone}
          focusedMs={step.focusedMs}
          userName={displayName(user?.name ?? '')}
          onUndo={() => props.onUndo(step.taskId)}
          onClose={onClose}
        />
      )}

      {toast && <Toast key={toast} message={toast} onDone={onToastDone} />}
    </>
  );
}
