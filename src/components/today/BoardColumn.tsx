// The one list on the Today board (Official or Personal), using the full width:
// cards in a grid ("Cards" view) or slim rows ("List" view: two columns of rows on wide
// screens, one on narrower screens and phones). A small drawing that changes every day sits
// in the bottom-right corner, in an empty strip kept for it.
import { useDroppable } from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext } from '@dnd-kit/sortable';
import { cardStatus, type BoardCard } from '../../logic/board';
import type { BoardView, Category, Id, LocalDate } from '../../types';
import { BoardPlant } from './BoardPlant';
import { SortableTaskCard } from './SortableTaskCard';
import styles from './BoardColumn.module.css';

interface Props {
  category: Category;
  cards: BoardCard[];
  view: BoardView;
  today: LocalDate;
  onOpenTask: (id: Id) => void;
}

const CATEGORY_NAMES: Record<Category, string> = {
  personal: 'Personal',
  official: 'Official',
};

export function BoardColumn({ category, cards, view, today, onOpenTask }: Props) {
  // The whole list is a drop target, so cards can be dropped on its empty part.
  const { setNodeRef, isOver } = useDroppable({ id: category });
  const name = CATEGORY_NAMES[category];
  const List = view === 'list' ? 'ul' : 'div'; // list rows are <li>s
  const count = `${cards.length} task${cards.length === 1 ? '' : 's'}`;
  const classes = [styles.column, styles[category], isOver ? styles.over : '']
    .filter(Boolean)
    .join(' ');

  return (
    <section ref={setNodeRef} className={classes} aria-label={`${name} tasks`}>
      <BoardPlant today={today} />
      <div className={styles.header}>
        <h2 className={styles.name}>{name}</h2>
        <span className={styles.count}>{count}</span>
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
