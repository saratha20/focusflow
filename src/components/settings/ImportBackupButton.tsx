// "Import backup": pick a file → check it → "Replace your current data…?" → restore.
// Used in Settings (a button) and on the welcome screen (a "Restore it" link).
import { useRef, useState, type ChangeEvent } from 'react';
import { backupTaskCount, parseBackup } from '../../logic/backup';
import { formatDateTime } from '../../logic/dates';
import { SCHEMA_VERSION } from '../../storage';
import { readTextFile } from '../../fileBackup';
import { useBackup } from '../../state/useBackup';
import type { BackupFile } from '../../types';
import { Button } from '../common/Button';
import { QuestionDialog } from '../common/QuestionDialog';
import styles from './BackupSection.module.css';

interface Props {
  /** "button" in Settings; "link" on the welcome screen. */
  look?: 'button' | 'link';
}

export function ImportBackupButton({ look = 'button' }: Props) {
  const { restore } = useBackup();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // so choosing the same file again still works
    if (!file) return;
    setError(null);
    const result = parseBackup(await readTextFile(file), SCHEMA_VERSION);
    if (result.ok) setPending(result.backup);
    else setError(result.error);
  }

  async function replace() {
    if (!pending) return;
    const backup = pending;
    setPending(null);
    try {
      await restore(backup); // shows "Backup restored" by itself
    } catch {
      setError('Sorry, the backup could not be restored. Your browser storage may be full.');
    }
  }

  const count = pending ? backupTaskCount(pending) : 0;
  return (
    <>
      {look === 'button' ? (
        <Button onClick={() => inputRef.current?.click()}>⬆ Import backup</Button>
      ) : (
        <button type="button" className={styles.link} onClick={() => inputRef.current?.click()}>
          Restore it
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className={styles.fileInput}
        aria-label="Choose a backup file"
        tabIndex={-1}
        onChange={(e) => void handleFile(e)}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {pending && (
        <QuestionDialog
          title="Restore backup?"
          icon="🗂️"
          yesLabel="Replace"
          noLabel="Cancel"
          onYes={() => void replace()}
          onNo={() => setPending(null)}
        >
          {/* One paragraph, so it wraps like normal text; the date and "?" stay together. */}
          <p>
            Replace your current data with this backup from{' '}
            <strong className={styles.noWrap}>{formatDateTime(pending.exportedAt)}?</strong> (
            {count} {count === 1 ? 'task' : 'tasks'})
          </p>
        </QuestionDialog>
      )}
    </>
  );
}
