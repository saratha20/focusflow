// Settings → Backup: "Last backup: …", Export backup, Import backup and (Chrome/Edge only)
// auto-backup. Import checks the file and asks before replacing anything.
import { useCallback, useState } from 'react';
import { backupAgeText } from '../../logic/backup';
import { useAppData } from '../../state/useAppData';
import { useBackup } from '../../state/useBackup';
import { Button } from '../common/Button';
import { Toast } from '../celebrations/Toast';
import { AutoBackupSettings } from './AutoBackupSettings';
import { ImportBackupButton } from './ImportBackupButton';
import styles from './BackupSection.module.css';

export function BackupSection() {
  const { today } = useAppData();
  const { lastBackupAt, exportNow } = useBackup();
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  return (
    <section className={styles.group} aria-labelledby="backup-heading">
      <h3 id="backup-heading" className={styles.heading}>
        Backup
      </h3>
      <p className={styles.status}>
        Last backup: <strong>{backupAgeText(lastBackupAt, today)}</strong>
      </p>
      <p className={styles.help}>
        Clearing your browser&apos;s &ldquo;cookies and site data&rdquo; deletes everything. A
        backup file lets you get it all back.
      </p>
      <div className={styles.buttons}>
        <Button variant="primary" onClick={() => void exportNow()}>
          ⬇ Export backup
        </Button>
        <ImportBackupButton onRestored={() => setToast('Backup restored')} />
      </div>
      <AutoBackupSettings />
      {toast && <Toast message={toast} onDone={hideToast} />}
    </section>
  );
}
