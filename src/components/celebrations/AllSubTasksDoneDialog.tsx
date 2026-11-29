import { QuestionDialog } from '../common/QuestionDialog';

interface Props {
  taskTitle: string;
  onYes: () => void;
  onNo: () => void;
}

/** Asked when the last sub-task is ticked: "All sub-tasks done — mark '…' as complete?" */
export function AllSubTasksDoneDialog({ taskTitle, onYes, onNo }: Props) {
  return (
    <QuestionDialog
      title="All sub-tasks done"
      icon="✅"
      yesLabel="Yes, complete it"
      noLabel="Not yet"
      onYes={onYes}
      onNo={onNo}
    >
      <p>
        All sub-tasks done — mark <strong>'{taskTitle}'</strong> as complete?
      </p>
    </QuestionDialog>
  );
}
