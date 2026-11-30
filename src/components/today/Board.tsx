// The two columns plus drag-and-drop (requirements section 3, using @dnd-kit).
// While a card is being dragged we keep a temporary "arrangement" (which ids are in which
// column); when it's dropped, the new order/category is saved through useTasks.
import { useState } from 'react';
import {
  closestCorners,
  DndContext,
  pointerWithin,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { buildBoard, moveInArrangement, type BoardArrangement } from '../../logic/board';
import { useTasks } from '../../state/useTasks';
import type { BoardView, Category, Id, LocalDate } from '../../types';
import { BoardColumn } from './BoardColumn';
import styles from './Board.module.css';

interface Props {
  today: LocalDate;
  focusMode: Category;
  view: BoardView;
  onOpenTask: (id: Id) => void;
  onSwitchMode: (mode: Category) => void;
}

/** Official always comes first (left), Personal second (right). */
const ORDER: Category[] = ['official', 'personal'];

const isColumn = (id: unknown): id is Category => id === 'personal' || id === 'official';

export function Board({ today, focusMode, view, onOpenTask, onSwitchMode }: Props) {
  const { tasks, arrangeBoard } = useTasks();
  const columns = buildBoard(tasks, today);
  const saved: BoardArrangement = {
    personal: columns.personal.map((c) => c.task.id),
    official: columns.official.map((c) => c.task.id),
  };
  const [dragging, setDragging] = useState<BoardArrangement | null>(null);
  /** The column that is folded into a slim strip right now. */
  const stripCategory: Category = focusMode === 'official' ? 'personal' : 'official';
  const arrangement = dragging ?? saved;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), // a click still selects the card
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }), // press and hold
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const allCards = [...columns.personal, ...columns.official];
  const titleOf = (id: unknown) => allCards.find((c) => c.task.id === id)?.task.title ?? 'card';
  const columnOf = (id: unknown, arr: BoardArrangement): Category | null =>
    isColumn(id)
      ? id
      : arr.personal.includes(id as Id)
        ? 'personal'
        : arr.official.includes(id as Id)
          ? 'official'
          : null;

  // If the pointer is over the strip, that wins; otherwise pick the nearest card/column.
  const collisionDetection: CollisionDetection = (args) => {
    const hits = pointerWithin(args);
    const onStrip = hits.find((hit) => hit.id === stripCategory);
    return onStrip ? [onStrip] : closestCorners(args);
  };

  // While dragging inside the focused column, move the card so the gap opens up under the pointer.
  // (Over the strip we only highlight it; the card moves there when it's dropped.)
  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || !dragging || over.id === stripCategory) return;
    const from = columnOf(active.id, dragging);
    const to = columnOf(over.id, dragging);
    if (!from || !to || from === to) return;
    const index = isColumn(over.id) ? dragging[to].length : dragging[to].indexOf(over.id as Id);
    setDragging(moveInArrangement(dragging, active.id as Id, to, index));
  }

  async function handleDragEnd({ active, over }: DragEndEvent) {
    let final = dragging ?? saved;
    const to = over ? columnOf(over.id, final) : null;
    if (over?.id === stripCategory) {
      // Dropped on the strip: the card goes to the end of that category.
      final = moveInArrangement(final, active.id as Id, stripCategory, Infinity);
    } else if (over && to && !isColumn(over.id)) {
      final = moveInArrangement(final, active.id as Id, to, final[to].indexOf(over.id as Id));
    }
    await arrangeBoard(final);
    setDragging(null);
  }

  // What screen readers hear while dragging (task names instead of internal ids).
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} is over ${isColumn(over.id) ? `the ${over.id} column` : titleOf(over.id)}.`
        : `${titleOf(active.id)} is no longer over a column.`,
    onDragEnd: ({ active, over }) =>
      over ? `${titleOf(active.id)} was dropped.` : `${titleOf(active.id)} was put back.`,
    onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
  };

  const cardsFor = (category: Category) =>
    arrangement[category]
      .map((id) => allCards.find((c) => c.task.id === id))
      .filter((c) => c !== undefined);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      accessibility={{ announcements }}
      onDragStart={() => setDragging(saved)}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <div className={styles.board}>
        {ORDER.map((category) => (
          <BoardColumn
            key={category}
            category={category}
            cards={cardsFor(category)}
            focused={focusMode === category}
            view={view}
            today={today}
            onOpenTask={onOpenTask}
            onSwitchMode={onSwitchMode}
          />
        ))}
      </div>
    </DndContext>
  );
}
