import { deletedAgoText, deletesInText } from '../../logic/bin';
import type { DeletedTask, LocalDate } from '../../types';
import { Button } from '../common/Button';
import { CategoryPill } from '../common/CategoryPill';
import styles from './RecentlyDeleted.module.css';

interface Props {
  item: DeletedTask;
  today: LocalDate;
  onRestore: () => void;
  onDeleteForever: () => void;
}

/** One task in "Recently deleted": title, category, when it was deleted and when it goes. */
export function DeletedTaskRow({ item, today, onRestore, onDeleteForever }: Props) {
  const { task } = item;
  return (
    <li className={styles.row}>
      <span className={styles.title}>{task.title}</span>
      <div className={styles.meta}>
        <CategoryPill category={task.category} />
        <span>{deletedAgoText(item, today)}</span>
        <span aria-hidden="true">·</span>
        <span>{deletesInText(item, today)}</span>
      </div>
      <div className={styles.actions}>
        <Button onClick={onRestore} aria-label={`Restore ${task.title}`}>
          ↩ Restore
        </Button>
        <Button
          variant="danger"
          onClick={onDeleteForever}
          aria-label={`Delete ${task.title} forever`}
        >
          Delete forever
        </Button>
      </div>
    </li>
  );
}
