import { groupPoolTasks } from '../../logic/tasks';
import { todayLocal } from '../../logic/dates';
import { useTasks } from '../../state/useTasks';
import type { Task } from '../../types';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { PoolTaskRow } from './PoolTaskRow';
import { RecentlyDeleted } from './RecentlyDeleted';
import styles from './TaskPoolPanel.module.css';

interface Props {
  onClose: () => void;
  onAddTask: () => void;
  onEditTask: (id: string) => void;
}

/** Side panel listing every unfinished task, in three groups, plus "Recently deleted". */
export function TaskPoolPanel({ onClose, onAddTask, onEditTask }: Props) {
  const { tasks, schedule } = useTasks();
  const groups = groupPoolTasks(tasks, todayLocal());
  const total = groups.unscheduled.length + groups.today.length + groups.upcoming.length;

  const section = (title: string, list: Task[]) =>
    list.length > 0 && (
      <section className={styles.section} aria-label={title}>
        <h3 className={styles.heading}>
          {title} <span className={styles.count}>{list.length}</span>
        </h3>
        <ul className={styles.list}>
          {list.map((task) => (
            <PoolTaskRow
              key={task.id}
              task={task}
              onSchedule={(day) => schedule(task.id, day)}
              onEdit={() => onEditTask(task.id)}
            />
          ))}
        </ul>
      </section>
    );

  return (
    <Modal title="Task Pool" variant="side" onClose={onClose}>
      <div className={styles.panel}>
        <Button variant="primary" fullWidth onClick={onAddTask}>
          + Add to pool
        </Button>
        {total === 0 ? (
          <p className={styles.empty}>
            Your pool is empty. Add your first task, and it will show up here.
          </p>
        ) : (
          <>
            {section('Not scheduled yet', groups.unscheduled)}
            {section('Today', groups.today)}
            {section('Upcoming', groups.upcoming)}
          </>
        )}
        <RecentlyDeleted />
      </div>
    </Modal>
  );
}
