// Auto-backup to a file (Chrome/Edge on a computer only — hidden everywhere else).
import { useBackup } from '../../state/useBackup';
import { Button } from '../common/Button';
import styles from './BackupSection.module.css';

export function AutoBackupSettings() {
  const {
    autoBackup,
    autoBackupFileName,
    turnOnAutoBackup,
    reconnectAutoBackup,
    turnOffAutoBackup,
  } = useBackup();
  if (autoBackup === 'unsupported') return null;

  return (
    <div className={styles.auto}>
      {autoBackup === 'off' && (
        <>
          <p className={styles.status}>
            Auto-backup: <strong>Off</strong>
          </p>
          <p className={styles.help}>
            Pick a file once, and FocusFlow keeps it up to date after every change.
          </p>
          <div className={styles.buttons}>
            <Button onClick={() => void turnOnAutoBackup()}>Turn on auto-backup</Button>
          </div>
        </>
      )}
      {autoBackup === 'on' && (
        <>
          <p className={styles.status}>
            Auto-backup: <strong>On</strong> · saving to {autoBackupFileName}
          </p>
          <div className={styles.buttons}>
            <Button variant="ghost" onClick={() => void turnOffAutoBackup()}>
              Turn off
            </Button>
          </div>
        </>
      )}
      {autoBackup === 'paused' && (
        <>
          <p className={styles.status}>
            Auto-backup: <strong>Paused</strong> · {autoBackupFileName}
          </p>
          <p className={styles.help}>
            The browser asks again after a restart. Click Reconnect to carry on.
          </p>
          <div className={styles.buttons}>
            <Button variant="primary" onClick={() => void reconnectAutoBackup()}>
              Reconnect
            </Button>
            <Button variant="ghost" onClick={() => void turnOffAutoBackup()}>
              Turn off
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
