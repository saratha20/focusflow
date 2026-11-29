import { useState, type FormEvent } from 'react';
import { MAX_TITLE_LENGTH } from '../../logic/tasks';
import { Button } from '../common/Button';
import styles from '../common/Form.module.css';

interface Props {
  initial: string;
  onNext: (title: string) => void;
}

/** Step 1: the task's name. */
export function NameStep({ initial, onNext }: Props) {
  const [title, setTitle] = useState(initial);
  const trimmed = title.trim();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (trimmed) onNext(trimmed);
  }

  return (
    <form className={styles.step} onSubmit={submit}>
      <div className={styles.field}>
        <label htmlFor="task-name" className={styles.question}>
          What do you need to do?
        </label>
        <input
          id="task-name"
          className={styles.input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          placeholder="e.g. Prepare Q4 client report"
          autoComplete="off"
        />
      </div>
      <div className={styles.actions}>
        <span />
        <Button type="submit" variant="primary" disabled={!trimmed}>
          Next
        </Button>
      </div>
    </form>
  );
}
