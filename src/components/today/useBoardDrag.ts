// Drag-and-drop settings and handlers for the Today board (using @dnd-kit).
// While a card is dragged we keep a temporary "arrangement" (which ids are in which list);
// when it's dropped, the result (see finishDrop in logic/board.ts) is saved.
import { useState } from 'react';
import {
  closestCorners,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { finishDrop, moveToDropId, type BoardArrangement } from '../../logic/board';
import type { Category, Id } from '../../types';

export function useBoardDrag(
  saved: BoardArrangement,
  /** The category NOT shown on the board: its switch button is the "move there" target. */
  otherCategory: Category,
  titleOf: (id: unknown) => string,
  save: (arrangement: BoardArrangement) => Promise<void>,
) {
  const [dragging, setDragging] = useState<BoardArrangement | null>(null);
  const moveTarget = moveToDropId(otherCategory);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), // a click still selects the card
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }), // press and hold
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Pointer over the switch button → that wins. Otherwise the nearest card in the list
  // (the switch button is left out, so it's only chosen when you're really on it).
  const collisionDetection: CollisionDetection = (args) => {
    const onSwitch = pointerWithin(args).find((hit) => hit.id === moveTarget);
    if (onSwitch) return [onSwitch];
    const listOnly = args.droppableContainers.filter((c) => !String(c.id).startsWith('move-to-'));
    return closestCorners({ ...args, droppableContainers: listOnly });
  };

  async function onDragEnd({ active, over }: DragEndEvent) {
    await save(finishDrop(dragging ?? saved, active.id as Id, over?.id ?? null));
    setDragging(null);
  }

  const nameOfTarget = (id: unknown) =>
    String(id).startsWith('move-to-')
      ? `the ${String(id).slice('move-to-'.length)} button (drop to move it there)`
      : titleOf(id);

  // What screen readers hear while dragging (task names instead of internal ids).
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${titleOf(active.id)} is over ${nameOfTarget(over.id)}.`
        : `${titleOf(active.id)} is no longer over a list.`,
    onDragEnd: ({ active, over }) =>
      over ? `${titleOf(active.id)} was dropped.` : `${titleOf(active.id)} was put back.`,
    onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
  };

  return {
    arrangement: dragging ?? saved,
    contextProps: {
      sensors,
      collisionDetection,
      accessibility: { announcements },
      onDragStart: () => setDragging(saved),
      onDragEnd,
      onDragCancel: () => setDragging(null),
    },
  };
}
