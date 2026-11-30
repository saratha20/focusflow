// Auto-backup (Chrome/Edge on a computer): keeps one chosen file up to date.
// After any data change it waits ~3 seconds of quiet, then rewrites the whole file.
// If the browser has forgotten the permission (e.g. after a restart) it is "paused"
// until the user clicks Reconnect — never an error message.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as storage from '../storage';
import { backupToText } from '../logic/backup';
import { isPretendDateActive, nowMs } from '../logic/dates';
import {
  canAutoBackupToFile,
  hasWritePermission,
  pickAutoBackupFile,
  writeTextToFile,
} from '../fileBackup';
import type { AutoBackupStatus } from '../types';

/** Wait this long after the last change before writing (so typing doesn't write every key). */
export const AUTO_BACKUP_DELAY_MS = 3000;

export function useAutoBackup(onBackedUp: () => Promise<void>) {
  // Test mode (?today=) never writes to the real auto-backup file.
  const supported = canAutoBackupToFile() && !isPretendDateActive();
  const [status, setStatus] = useState<AutoBackupStatus>(supported ? 'off' : 'unsupported');
  const [fileName, setFileName] = useState<string | null>(null);
  // False until we know whether auto-backup was already on (so nothing asks too early).
  const [checked, setChecked] = useState(!supported);
  const handleRef = useRef<FileSystemFileHandle | null>(null);

  const use = (handle: FileSystemFileHandle | null) => {
    handleRef.current = handle;
    setFileName(handle?.name ?? null);
  };

  /** Writes the backup file now. Pauses (quietly) if the browser says no. */
  const writeNow = useCallback(async () => {
    const handle = handleRef.current;
    if (!handle) return;
    const text = backupToText(await storage.exportBackup(nowMs()));
    if (await writeTextToFile(handle, text)) {
      setStatus('on');
      await onBackedUp();
    } else {
      setStatus('paused');
    }
  }, [onBackedUp]);

  // On start: is there a file from before, and may we still write to it?
  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    (async () => {
      const handle = await storage.getAutoBackupHandle();
      if (cancelled) return;
      if (handle) {
        use(handle);
        const allowed = await hasWritePermission(handle, false);
        if (cancelled) return;
        setStatus(allowed ? 'on' : 'paused');
      }
      setChecked(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [supported]);

  // While on: listen for changes and write after a quiet moment.
  useEffect(() => {
    if (status !== 'on') return;
    let timer: number | undefined;
    const stop = storage.onDataChange(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(writeNow, AUTO_BACKUP_DELAY_MS);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [status, writeNow]);

  /** Returns false if the user pressed Cancel in the save window. */
  const turnOn = useCallback(async (): Promise<boolean> => {
    const handle = await pickAutoBackupFile();
    if (!handle) return false;
    await storage.saveAutoBackupHandle(handle);
    use(handle);
    await writeNow();
    return true;
  }, [writeNow]);

  const reconnect = useCallback(async () => {
    const handle = handleRef.current;
    if (handle && (await hasWritePermission(handle, true))) await writeNow();
  }, [writeNow]);

  const turnOff = useCallback(async () => {
    await storage.saveAutoBackupHandle(null);
    use(null);
    setStatus('off');
  }, []);

  return { status, checked, fileName, turnOn, reconnect, turnOff };
}
