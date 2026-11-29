import type { ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import styles from './QuestionDialog.module.css';

interface Props {
  title: string;
  icon: string;
  children: ReactNode;
  yesLabel: string;
  noLabel: string;
  onYes: () => void;
  /** "No" — also used when the popup is closed with Esc or ✕. */
  onNo: () => void;
}

/**
 * A small popup that asks one question with two answers, e.g. "Did you complete this task?".
 * The cursor starts on the main ("yes") button, so Enter answers it.
 */
export function QuestionDialog({ title, icon, children, yesLabel, noLabel, onYes, onNo }: Props) {
  return (
    <Modal title={title} onClose={onNo}>
      <div className={styles.box}>
        <div className={styles.icon} aria-hidden="true">
          {icon}
        </div>
        <div className={styles.message}>{children}</div>
        <div className={styles.actions}>
          <Button onClick={onNo}>{noLabel}</Button>
          <Button variant="primary" onClick={onYes} data-autofocus>
            {yesLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
