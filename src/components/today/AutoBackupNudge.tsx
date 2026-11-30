// "Protect your tasks 🛡️" — a friendly popup asking to turn on auto-backup.
// Only on Chrome/Edge computers, while auto-backup is off, when there is at least one task,
// and only once no other popup has been open for a moment.
import { useEffect, useState } from 'react';
import { shouldShowAutoBackupNudge } from '../../logic/backup';
import { isPretendDateActive, nowMs } from '../../logic/dates';
import { canAutoBackupToFile } from '../../fileBackup';
import { useAppData } from '../../state/useAppData';
import { useBackup } from '../../state/useBackup';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { useOpenModalCount } from '../common/modalStack';
import styles from './AutoBackupNudge.module.css';

/** Wait this long with no popup open before asking (popups often follow each other). */
export const NUDGE_QUIET_MS = 1500;

export function AutoBackupNudge() {
  const { tasks } = useAppData();
  const backup = useBackup();
  const openPopups = useOpenModalCount();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const testMode = isPretendDateActive();

  const wanted =
    backup.autoBackupChecked &&
    backup.nudge !== null &&
    shouldShowAutoBackupNudge({
      browserCanAutoBackup: canAutoBackupToFile(),
      autoBackup: backup.autoBackup,
      taskCount: tasks.length,
      nudge: backup.nudge,
      testMode,
      now: nowMs(),
    });

  useEffect(() => {
    if (open || !wanted || openPopups > 0) return;
    const id = window.setTimeout(() => setOpen(true), NUDGE_QUIET_MS);
    return () => window.clearTimeout(id);
  }, [open, wanted, openPopups]);

  if (!open) return null;

  async function answer(choice: 'later' | 'never') {
    setOpen(false);
    await backup.answerNudge(choice);
  }

  async function turnOn() {
    setBusy(true);
    const turnedOn = await backup.turnOnAutoBackup();
    setBusy(false);
    if (turnedOn) setOpen(false);
    else await answer('later'); // Cancel in the save window counts as "Later"
  }

  return (
    <Modal title="Protect your tasks 🛡️" onClose={() => void answer('later')}>
      <div className={styles.box}>
        <div className={styles.icon} aria-hidden="true">
          🛡️
        </div>
        <p className={styles.text}>
          Your tasks live only in this browser. Turn on auto-backup and FocusFlow will keep a copy
          in a file on your computer.
        </p>
        {testMode && (
          <p className={styles.test}>
            🧪 Test mode: turning it on only works on the normal link (without ?today=).
          </p>
        )}
        <div className={styles.actions}>
          <Button onClick={() => void answer('later')}>Later</Button>
          <Button
            variant="primary"
            onClick={() => void turnOn()}
            disabled={busy || testMode}
            data-autofocus
          >
            Turn on auto-backup
          </Button>
        </div>
        <button type="button" className={styles.never} onClick={() => void answer('never')}>
          Don&apos;t ask again
        </button>
      </div>
    </Modal>
  );
}
