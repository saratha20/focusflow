import { formatLongDate, todayLocal } from '../../logic/dates';
import { groupPoolTasks } from '../../logic/tasks';
import { useTasks } from '../../state/useTasks';
import { Button } from '../common/Button';
import { ComingSoon } from '../common/ComingSoon';
import styles from './TodayPage.module.css';

interface Props {
  userName: string;
  onOpenPool: () => void;
}

/** The Today tab. Sprint 1: date, greeting and today's task count; the board arrives in Sprint 2. */
export function TodayPage({ userName, onOpenPool }: Props) {
  const { tasks } = useTasks();
  const today = todayLocal();
  const count = groupPoolTasks(tasks, today).today.length;

  return (
    <>
      <section>
        <p className={styles.date}>{formatLongDate(today)}</p>
        <h1 className={styles.heading}>Hi {userName}, let's make today count.</h1>
      </section>
      <ComingSoon title="Your Personal and Official lists" sprint="Sprint 2">
        {count === 0
          ? 'Nothing planned for today yet. Use "Add to pool" (or press N) to add a task.'
          : `You have ${count} task${count === 1 ? '' : 's'} planned for today. They will appear here as cards in two columns — for now you can see them in the Task Pool.`}
      </ComingSoon>
      {count > 0 && (
        <div>
          <Button onClick={onOpenPool}>Open Task Pool</Button>
        </div>
      )}
    </>
  );
}
