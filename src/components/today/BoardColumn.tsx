// One Trello-style column (Personal or Official) on the Today board.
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
  /** Phones only: the column that is NOT in focus can be folded away. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenTask: (id: Id) => void;
}

const NAMES: Record<Category, string> = { personal: 'Personal', official: 'Official' };

export function BoardColumn(props: Props) {
  const { category, cards, focused, today, collapsed, onToggleCollapsed, onOpenTask } = props;
  // The column itself is a drop target, so cards can be dropped into an empty column too.
  const { setNodeRef, isOver } = useDroppable({ id: category });
  const name = NAMES[category];
  const listId = `column-${category}`;
  const classes = [
    styles.column,
    styles[category],
    focused ? styles.focused : styles.small,
    collapsed && !focused ? styles.collapsed : '',
    isOver ? styles.over : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section ref={setNodeRef} className={classes} aria-label={`${name} tasks`}>
      <div className={styles.header}>
        <h2 className={styles.name}>{name}</h2>
        <span className={styles.count}>
          {cards.length} task{cards.length === 1 ? '' : 's'}
        </span>
        {focused && <span className={styles.inFocus}>IN FOCUS</span>}
        {!focused && (
          <button
            type="button"
            className={styles.collapse}
            aria-expanded={!collapsed}
            aria-controls={listId}
            onClick={onToggleCollapsed}
          >
            {collapsed ? 'Show' : 'Hide'}
          </button>
        )}
      </div>

      <SortableContext items={cards.map((c) => c.task.id)} strategy={rectSortingStrategy}>
        <div id={listId} className={styles.cards}>
          {cards.map(({ task, subTasksForDay }) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              status={cardStatus(task, today)}
              subTasksForDay={subTasksForDay}
              large={focused}
              onOpen={() => onOpenTask(task.id)}
            />
          ))}
          {cards.length === 0 && (
            <p className={styles.empty}>
              No {name.toLowerCase()} tasks for today. Drop a card here.
            </p>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
