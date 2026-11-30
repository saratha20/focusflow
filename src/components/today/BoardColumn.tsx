// One column (Official or Personal) on the Today board. It has two looks:
// - in focus: fills the board, cards in a grid ("Cards" view) or slim rows ("List" view: two
//   columns of rows on wide screens, one on narrower screens and phones);
// - not in focus: a slim, quiet strip showing only "Personal · 2". Clicking the strip
//   switches to that mode, and dropping a card on it moves the card to that category.
import { useDroppable } from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext } from '@dnd-kit/sortable';
import { cardStatus, type BoardCard } from '../../logic/board';
import type { BoardView, Category, Id, LocalDate } from '../../types';
import { SortableTaskCard } from './SortableTaskCard';
import styles from './BoardColumn.module.css';

interface Props {
  category: Category;
  cards: BoardCard[];
  focused: boolean;
  view: BoardView;
  today: LocalDate;
  onOpenTask: (id: Id) => void;
  onSwitchMode: (mode: Category) => void;
}

const CATEGORY_NAMES: Record<Category, string> = {
  personal: 'Personal',
  official: 'Official',
};

export function BoardColumn(props: Props) {
  const { category, cards, focused, view, today, onOpenTask, onSwitchMode } = props;
  // The whole column (or strip) is a drop target, so cards can be dropped on it.
  const { setNodeRef, isOver } = useDroppable({ id: category });
  const name = CATEGORY_NAMES[category];
  const List = view === 'list' ? 'ul' : 'div'; // list rows are <li>s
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
      {/* The grid strategy works for both views, including the 2-column list on wide screens. */}
      <SortableContext items={cards.map((c) => c.task.id)} strategy={rectSortingStrategy}>
        {cards.length === 0 ? (
          <p className={styles.empty}>No {name.toLowerCase()} tasks for today.</p>
        ) : (
          <List className={view === 'list' ? styles.rows : styles.cards}>
            {cards.map(({ task, subTasksForDay }) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                status={cardStatus(task, today)}
                subTasksForDay={subTasksForDay}
                view={view}
                onEdit={() => onOpenTask(task.id)}
              />
            ))}
          </List>
        )}
      </SortableContext>
    </section>
  );
}
