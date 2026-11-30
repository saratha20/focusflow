// "Official | Personal" switch (Official first), with the number of today's tasks in each.
// The chosen list fills the board. While a card is being dragged, the OTHER button becomes a
// drop target ("Drop to move"): dropping the card there moves it to that category.
import { useDndContext, useDroppable } from '@dnd-kit/core';
import { moveToDropId } from '../../logic/board';
import type { Category } from '../../types';
import styles from './ModeToggle.module.css';

interface Props {
  value: Category;
  counts: Record<Category, number>;
  onChange: (mode: Category) => void;
}

const NAMES: Record<Category, string> = { official: 'Official', personal: 'Personal' };

export function ModeToggle({ value, counts, onChange }: Props) {
  return (
    <div className={styles.toggle} role="group" aria-label="Focus mode">
      {(['official', 'personal'] as const).map((mode) => (
        <ModeButton
          key={mode}
          mode={mode}
          pressed={value === mode}
          count={counts[mode]}
          onClick={() => onChange(mode)}
        />
      ))}
    </div>
  );
}

interface ButtonProps {
  mode: Category;
  pressed: boolean;
  count: number;
  onClick: () => void;
}

function ModeButton({ mode, pressed, count, onClick }: ButtonProps) {
  // Only the button of the list that is NOT shown accepts dropped cards.
  const { setNodeRef, isOver } = useDroppable({ id: moveToDropId(mode), disabled: pressed });
  const dragging = useDndContext().active !== null;
  const target = dragging && !pressed;
  const classes = [
    styles.option,
    styles[mode],
    target ? styles.target : '',
    target && isOver ? styles.over : '',
  ]
    .filter(Boolean)
    .join(' ');
  const tasks = `${count} task${count === 1 ? '' : 's'}`;
  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-pressed={pressed}
      className={classes}
      onClick={onClick}
      aria-label={`${NAMES[mode]} (${tasks})`}
    >
      {NAMES[mode]}
      <span className={styles.badge} aria-hidden="true">
        {count}
      </span>
      {target && (
        <span className={styles.hint} aria-hidden="true">
          Drop to move
        </span>
      )}
    </button>
  );
}
