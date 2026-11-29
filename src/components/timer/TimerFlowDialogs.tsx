// Draws whichever timer question or celebration is showing right now.
import { useAppData } from '../../state/useAppData';
import type { StoppedTimer } from '../../state/useTimer';
import { workName } from '../../logic/timer';
import type { Id } from '../../types';
import { QuestionDialog } from '../common/QuestionDialog';
import { AllDoneScreen } from '../celebrations/AllDoneScreen';
import { AllSubTasksDoneDialog } from '../celebrations/AllSubTasksDoneDialog';
import { CelebrationPopup } from '../celebrations/CelebrationPopup';
import { Toast } from '../celebrations/Toast';
import { StopTimerDialog } from './StopTimerDialog';

export type FlowStep =
  | { kind: 'switch'; taskId: Id; subTaskId: Id | null }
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
  onSwitch: (taskId: Id, subTaskId: Id | null) => void;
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
          title="Switch tasks?"
          icon="⏱️"
          yesLabel="Stop and start this one"
          noLabel="Keep current"
          onYes={() => props.onSwitch(step.taskId, step.subTaskId)}
          onNo={onClose}
        >
          <p>
            You're timing{' '}
            <strong>
              '{workName(find(activeTimer?.taskId ?? ''), activeTimer?.subTaskId ?? null)}'
            </strong>
            .
          </p>
          <p>
            Stop it (the time so far is saved) and start{' '}
            <strong>'{workName(find(step.taskId), step.subTaskId)}'</strong>?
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
          userName={user?.name ?? ''}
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
          userName={user?.name ?? ''}
          onUndo={() => props.onUndo(step.taskId)}
          onClose={onClose}
        />
      )}

      {toast && <Toast key={toast} message={toast} onDone={onToastDone} />}
    </>
  );
}
