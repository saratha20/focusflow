// Connects a task card (or list row) to drag-and-drop (@dnd-kit) and to the timer bar's
// selection: clicking it picks it for Start; ✏️ opens Task details.
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CardStatus } from '../../logic/board';
import { useAppData } from '../../state/useAppData';
import { useTimerFlow } from '../../state/useTimerFlow';
import type { BoardView, SubTask, Task } from '../../types';
import { TaskCard } from './TaskCard';
import { TaskRow } from './TaskRow';
import type { SelectState } from './TaskTag';

interface Props {
  task: Task;
  status: CardStatus;
  subTasksForDay: SubTask[];
  view: BoardView;
  onEdit: () => void;
}

export function SortableTaskCard({ view, ...props }: Props) {
  const { activeTimer } = useAppData();
  const { selected, select } = useTimerFlow();
  const timed = activeTimer?.taskId === props.task.id ? activeTimer : null;
  const selectState: SelectState = timed
    ? timed.status
    : selected?.taskId === props.task.id
      ? 'selected'
      : null;
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.task.id });

  const View = view === 'list' ? TaskRow : TaskCard;
  return (
    <View
      {...props}
      selectState={selectState}
      onSelect={() => select(props.task.id, null)}
      cardRef={setNodeRef}
      cardListeners={listeners} // mouse / touch: drag the whole card
      handleRef={setActivatorNodeRef} // keyboard: only the ⠿ handle starts a drag
      handleAttributes={attributes}
      dragStyle={{ transform: CSS.Translate.toString(transform), transition }}
      isDragging={isDragging}
    />
  );
}
