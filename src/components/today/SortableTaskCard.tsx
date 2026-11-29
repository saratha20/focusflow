// Connects a TaskCard to drag-and-drop (@dnd-kit).
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CardStatus } from '../../logic/board';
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
      cardRef={setNodeRef}
      cardListeners={listeners} // mouse / touch: drag the whole card
      handleRef={setActivatorNodeRef} // keyboard: only the ⠿ handle starts a drag
      handleAttributes={attributes}
      dragStyle={{ transform: CSS.Translate.toString(transform), transition }}
      isDragging={isDragging}
    />
  );
}
