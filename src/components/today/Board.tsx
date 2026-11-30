// The Today board: ONLY the chosen list (Official or Personal), using the full width.
// There is no side strip any more (owner's round 3): to move a card to the other category,
// drag it onto the other button of the "Official | Personal" switch, or use the Category
// switch in Task details (✏️).
// The drag area also wraps the sticky row passed in as `renderTop`, so the switch in it can
// receive drops. `renderTop` gets the number of tasks in each list for the switch's badges.
import type { ReactNode } from 'react';
import { DndContext } from '@dnd-kit/core';
import { buildBoard, type BoardArrangement } from '../../logic/board';
import { useTasks } from '../../state/useTasks';
import type { BoardView, Category, Id, LocalDate } from '../../types';
import { BoardColumn } from './BoardColumn';
import { useBoardDrag } from './useBoardDrag';

interface Props {
  today: LocalDate;
  focusMode: Category;
  view: BoardView;
  onOpenTask: (id: Id) => void;
  renderTop: (counts: Record<Category, number>) => ReactNode;
}

export function Board({ today, focusMode, view, onOpenTask, renderTop }: Props) {
  const { tasks, arrangeBoard } = useTasks();
  const columns = buildBoard(tasks, today);
  const saved: BoardArrangement = {
    personal: columns.personal.map((c) => c.task.id),
    official: columns.official.map((c) => c.task.id),
  };
  const allCards = [...columns.personal, ...columns.official];
  const titleOf = (id: unknown) => allCards.find((c) => c.task.id === id)?.task.title ?? 'card';
  const other: Category = focusMode === 'official' ? 'personal' : 'official';
  const { arrangement, contextProps } = useBoardDrag(saved, other, titleOf, arrangeBoard);

  const cards = arrangement[focusMode]
    .map((id) => allCards.find((c) => c.task.id === id))
    .filter((c) => c !== undefined);

  return (
    <DndContext {...contextProps}>
      {renderTop({ official: columns.official.length, personal: columns.personal.length })}
      <BoardColumn
        category={focusMode}
        cards={cards}
        view={view}
        today={today}
        onOpenTask={onOpenTask}
      />
    </DndContext>
  );
}
