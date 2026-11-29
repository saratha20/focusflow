import type { Category } from '../../types';
import { Button } from '../common/Button';
import { CategoryPill } from '../common/CategoryPill';
import styles from '../common/Form.module.css';
import own from './SubTaskQuestionStep.module.css';

interface Props {
  taskName: string;
  category: Category;
  /** true when the category was detected automatically (so we offer a "Switch" button). */
  autoDetected: boolean;
  onSwitchCategory: () => void;
  onAnswer: (hasSubTasks: boolean) => void;
  onBack: () => void;
}

/** "Are there any sub-tasks?" — also shows the category so a wrong guess can be fixed. */
export function SubTaskQuestionStep(props: Props) {
  const { taskName, category, autoDetected, onSwitchCategory, onAnswer, onBack } = props;
  return (
    <div className={styles.step}>
      <p className={styles.taskName}>{taskName}</p>
      <div className={own.category}>
        <CategoryPill category={category} />
        <span className={styles.hint}>
          {autoDetected ? 'Detected automatically' : 'Your choice'}
        </span>
        <Button variant="ghost" className={own.switch} onClick={onSwitchCategory}>
          Switch to {category === 'personal' ? 'Official' : 'Personal'}
        </Button>
      </div>
      <h3 className={styles.question}>Are there any sub-tasks?</h3>
      <p className={styles.hint}>
        Sub-tasks are smaller steps, e.g. "Collect sales data" for "Prepare Q4 client report".
      </p>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button onClick={() => onAnswer(false)}>No, save task</Button>
        <Button variant="primary" onClick={() => onAnswer(true)}>
          Yes, add sub-tasks
        </Button>
      </div>
    </div>
  );
}
