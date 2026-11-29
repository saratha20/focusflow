import type { Category, Priority } from '../../types';
import { Button } from '../common/Button';
import { CategoryPill } from '../common/CategoryPill';
import { PriorityPicker } from '../common/PriorityPicker';
import styles from '../common/Form.module.css';
import own from './SubTaskQuestionStep.module.css';

interface Props {
  taskName: string;
  category: Category;
  /** true when the category was detected automatically (so we offer a "Switch" button). */
  autoDetected: boolean;
  onSwitchCategory: () => void;
  priority: Priority;
  /** Why High was pre-selected (e.g. "urgent"), or null. */
  priorityWord: string | null;
  onPriorityChange: (priority: Priority) => void;
  onAnswer: (hasSubTasks: boolean) => void;
  onBack: () => void;
}

/**
 * "Are there any sub-tasks?" — also shows the category (so a wrong guess can be fixed)
 * and the one-click priority choice.
 */
export function SubTaskQuestionStep(props: Props) {
  const { taskName, category, autoDetected, onSwitchCategory, onAnswer, onBack } = props;
  const { priority, priorityWord, onPriorityChange } = props;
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
      <PriorityPicker
        value={priority}
        onChange={onPriorityChange}
        hint={
          priorityWord && priority === 'high'
            ? `Set to High because the name says “${priorityWord}”.`
            : null
        }
      />
      <h3 className={styles.question}>Are there any sub-tasks?</h3>
      <p className={styles.hint}>
        Sub-tasks are smaller steps, e.g. "Collect sales data" for "Prepare Q4 client report".
      </p>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button onClick={() => onAnswer(true)}>Yes, add sub-tasks</Button>
        {/* The default: the wizard puts the cursor here, so Enter saves the task. */}
        <Button variant="primary" data-default onClick={() => onAnswer(false)}>
          No, save task
        </Button>
      </div>
    </div>
  );
}
