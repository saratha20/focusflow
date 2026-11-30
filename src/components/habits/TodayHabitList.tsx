import { Button } from '../common/Button';
import { currentStreak, isHabitDone } from '../../logic/habits';
import { useHabits } from '../../state/useHabits';
import type { Habit } from '../../types';
import { HabitItem } from './HabitItem';
import styles from './TodayHabitList.module.css';

interface Props {
  onAdd: () => void;
  onEdit: (habit: Habit) => void;
}

/** Today's habits: click one to tick it (click again to untick). Habits start fresh each day. */
export function TodayHabitList({ onAdd, onEdit }: Props) {
  const { habits, habitLogs, today, toggleDay } = useHabits();

  return (
    <section className={styles.card} aria-labelledby="today-habits-title">
      <div className={styles.top}>
        <h2 id="today-habits-title" className={styles.title}>
          Today
        </h2>
        <Button variant="primary" onClick={onAdd}>
          + Add habit
        </Button>
      </div>

      {habits.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyIcon} aria-hidden="true">
            🌱
          </p>
          <p>No habits yet. Add one small thing you'd like to do every day.</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {habits.map((habit) => (
            <HabitItem
              key={habit.id}
              habit={habit}
              done={isHabitDone(habitLogs, habit.id, today)}
              streak={currentStreak(habit, habitLogs, today)}
              onToggle={() => void toggleDay(habit.id, today)}
              onEdit={() => onEdit(habit)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
