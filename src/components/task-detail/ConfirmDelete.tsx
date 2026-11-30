import { useEffect, useId, useRef } from 'react';
import { Button } from '../common/Button';
import styles from './ConfirmDelete.module.css';

interface Props {
  message: string;
  /** The red button's text (default "Delete"). */
  confirmLabel?: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * "Are you sure?" box (instead of the browser's own pop-up), used when deleting a task and
 * in "Recently deleted".
 * The cursor starts on Cancel, so pressing Enter by accident doesn't delete anything.
 */
export function ConfirmDelete({
  message,
  confirmLabel = 'Delete',
  busy,
  onCancel,
  onConfirm,
}: Props) {
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <div className={styles.box} role="group" aria-labelledby={messageId}>
      <div className={styles.icon} aria-hidden="true">
        🗑️
      </div>
      <p id={messageId} className={styles.message}>
        {message}
      </p>
      <div className={styles.actions}>
        <Button ref={cancelRef} onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="dangerFilled" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}
