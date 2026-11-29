import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import styles from '../common/QuestionDialog.module.css';

interface Props {
  busy: boolean;
  onSave: () => void;
  onDiscard: () => void;
  /** Go back to Task details without starting the timer (also Esc / ✕). */
  onCancel: () => void;
}

/**
 * Asked when ▶ is clicked on a sub-task while Task details has unsaved changes.
 * Starting the timer closes the popup, so the changes would otherwise be lost.
 */
export function SaveBeforeStartDialog({ busy, onSave, onDiscard, onCancel }: Props) {
  return (
    <Modal title="Save changes before starting the timer?" onClose={onCancel}>
      <div className={styles.box}>
        <div className={styles.icon} aria-hidden="true">
          💾
        </div>
        <div className={styles.message}>
          <p>You changed this task but haven't saved yet.</p>
        </div>
        <div className={styles.actions}>
          <Button onClick={onCancel}>Cancel</Button>
          <Button variant="danger" onClick={onDiscard}>
            Discard
          </Button>
          <Button variant="primary" onClick={onSave} disabled={busy} data-autofocus>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
}
