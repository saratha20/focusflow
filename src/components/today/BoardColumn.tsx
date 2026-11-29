// One column (Official or Personal) on the Today board. It has two looks:
// - in focus: fills the board, cards in a grid;
// - not in focus: a slim, quiet strip showing only "Personal · 2". Clicking the strip
//   switches to that mode, and dropping a card on it moves the card to that category.
import { useDroppable } from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext } from '@dnd-kit/sortable';
import { cardStatus, type BoardCard } from '../../logic/board';
import type { Category, Id, LocalDate } from '../../types';
import { SortableTaskCard } from './SortableTaskCard';
import styles from './BoardColumn.module.css';

interface Props {
  category: Category;
  cards: BoardCard[];
  focused: boolean;
  today: LocalDate;
  onOpenTask: (id: Id) => void;
  onSwitchMode: (mode: Category) => void;
}

const CATEGORY_NAMES: Record<Category, string> = {
  personal: 'Personal',
  official: 'Official',
};

export function BoardColumn({ category, cards, focused, today, onOpenTask, onSwitchMode }: Props) {
  // The whole column (or strip) is a drop target, so cards can be dropped on it.
  const { setNodeRef, isOver } = useDroppable({ id: category });
  const name = CATEGORY_NAMES[category];
  const count = `${cards.length} task${cards.length === 1 ? '' : 's'}`;
  const classes = [
    styles.column,
    styles[category],
    focused ? styles.focused : styles.strip,
    isOver ? styles.over : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (!focused) {
    return (
      <section ref={setNodeRef} className={classes} aria-label={`${name} tasks`}>
        <button
          type="button"
          className={styles.stripButton}
          onClick={() => onSwitchMode(category)}
          aria-label={`Switch to ${name} mode (${count})`}
        >
          <span className={styles.stripText} aria-hidden="true">
            {name} · {cards.length}
          </span>
          <span className={styles.arrow} aria-hidden="true">
            ▸
          </span>
        </button>
      </section>
    );
  }

  return (
    <section ref={setNodeRef} className={classes} aria-label={`${name} tasks`}>
      <div className={styles.header}>
        <h2 className={styles.name}>{name}</h2>
        <span className={styles.count}>{count}</span>
        <span className={styles.inFocus}>IN FOCUS</span>
      </div>
      <SortableContext items={cards.map((c) => c.task.id)} strategy={rectSortingStrategy}>
        <div className={styles.cards}>
          {cards.map(({ task, subTasksForDay }) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              status={cardStatus(task, today)}
              subTasksForDay={subTasksForDay}
              large
              onOpen={() => onOpenTask(task.id)}
            />
          ))}
          {cards.length === 0 && (
            <p className={styles.empty}>No {name.toLowerCase()} tasks for today.</p>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
