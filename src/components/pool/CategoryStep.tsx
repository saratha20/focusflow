import type { Category } from '../../types';
import { Button } from '../common/Button';
import styles from '../common/Form.module.css';
import own from './CategoryStep.module.css';

interface Props {
  taskName: string;
  /** The classifier's guess when it wasn't sure (shown as a hint), or null. */
  guess: Category | null;
  onChoose: (category: Category) => void;
  onBack: () => void;
}

/** Only shown when the app can't tell: "Personal or Official?" */
export function CategoryStep({ taskName, guess, onChoose, onBack }: Props) {
  return (
    <div className={styles.step}>
      <p className={styles.taskName}>{taskName}</p>
      <div className={styles.field}>
        <h3 className={styles.question}>Is this Personal or Official?</h3>
        <p className={styles.hint}>
          {guess
            ? `It might be ${guess === 'personal' ? 'Personal' : 'Official'}, but I'm not sure.`
            : "I couldn't tell from the name."}{' '}
          I'll remember your answer for similar tasks.
        </p>
      </div>
      <div className={own.choices}>
        <button
          type="button"
          className={`${own.choice} ${own.personal}`}
          onClick={() => onChoose('personal')}
        >
          <span aria-hidden="true">🏡</span> Personal
        </button>
        <button
          type="button"
          className={`${own.choice} ${own.official}`}
          onClick={() => onChoose('official')}
        >
          <span aria-hidden="true">💼</span> Official
        </button>
      </div>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
      </div>
    </div>
  );
}
