// Connects a TaskCard to drag-and-drop (@dnd-kit) and to the focus timer.
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CardStatus } from '../../logic/board';
import { useAppData } from '../../state/useAppData';
import { useTimerFlow } from '../../state/useTimerFlow';
import type { SubTask, Task } from '../../types';
import { TaskCard } from './TaskCard';

interface Props {
  task: Task;
  status: CardStatus;
  subTasksForDay: SubTask[];
  large: boolean;
  onOpen: () => void;
}

export function SortableTaskCard(props: Props) {
  const { activeTimer } = useAppData();
  const { requestStart } = useTimerFlow();
  const timed = activeTimer?.taskId === props.task.id;
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.task.id });

  return (
    <TaskCard
      {...props}
      timerState={timed ? activeTimer.status : null}
      // A paused timer on one of its sub-tasks resumes that sub-task; otherwise time the task.
      onStart={() => requestStart(props.task.id, timed ? activeTimer.subTaskId : null)}
      cardRef={setNodeRef}
      cardListeners={listeners} // mouse / touch: drag the whole card
      handleRef={setActivatorNodeRef} // keyboard: only the ⠿ handle starts a drag
      handleAttributes={attributes}
      dragStyle={{ transform: CSS.Translate.toString(transform), transition }}
      isDragging={isDragging}
    />
  );
}
