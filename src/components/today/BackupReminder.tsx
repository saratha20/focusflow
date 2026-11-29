// A small, gentle strip on the board: "Last backup: 9 days ago · Back up now",
// or "Auto-backup paused · Reconnect". The ✕ hides it for one day.
import { backupAgeText, shouldShowBackupReminder } from '../../logic/backup';
import { nowMs } from '../../logic/dates';
import { useAppData } from '../../state/useAppData';
import { useBackup } from '../../state/useBackup';
import styles from './BackupReminder.module.css';

export function BackupReminder() {
  const { tasks, today } = useAppData();
  const backup = useBackup();
  const now = nowMs();
  const hidden = backup.reminderHiddenUntil !== null && now < backup.reminderHiddenUntil;

  const paused = backup.autoBackup === 'paused' && !hidden;
  const remind =
    !paused &&
    shouldShowBackupReminder({
      taskCount: tasks.length,
      lastBackupAt: backup.lastBackupAt,
      hiddenUntil: backup.reminderHiddenUntil,
      autoBackupOn: backup.autoBackup === 'on',
      today,
      now,
    });
  if (!paused && !remind) return null;

  return (
    <div className={styles.banner} role="status">
      <span aria-hidden="true">💾</span>
      <span className={styles.text}>
        {paused
          ? 'Auto-backup paused'
          : `Last backup: ${backupAgeText(backup.lastBackupAt, today)}`}
        {' · '}
        <button
          type="button"
          className={styles.action}
          onClick={() => void (paused ? backup.reconnectAutoBackup() : backup.exportNow())}
        >
          {paused ? 'Reconnect' : 'Back up now'}
        </button>
      </span>
      <button
        type="button"
        className={styles.close}
        aria-label="Hide backup reminder for a day"
        onClick={() => void backup.dismissReminder()}
      >
        ✕
      </button>
    </div>
  );
}
