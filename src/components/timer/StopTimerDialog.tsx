import { formatDuration } from '../../logic/timer';
import { QuestionDialog } from '../common/QuestionDialog';

interface Props {
  /** "Task" or "Task › Sub-task". */
  name: string;
  isSubTask: boolean;
  /** Time worked in the run that was just stopped. */
  runMs: number;
  onYes: () => void;
  onNotYet: () => void;
}

/** Asked after Stop. The time is already saved either way; "Yes" also marks it done. */
export function StopTimerDialog({ name, isSubTask, runMs, onYes, onNotYet }: Props) {
  return (
    <QuestionDialog
      title={isSubTask ? 'Did you complete this sub-task?' : 'Did you complete this task?'}
      icon="🏁"
      yesLabel="Yes, it's done!"
      noLabel="Not yet"
      onYes={onYes}
      onNo={onNotYet}
    >
      <p>
        <strong>{name}</strong>
      </p>
      <p>You focused for {formatDuration(runMs)} this time. It's saved either way.</p>
    </QuestionDialog>
  );
}
