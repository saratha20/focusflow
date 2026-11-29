// Shares backup information and actions (export, restore, reminder, auto-backup)
// with Settings and the board. All saving still goes through storage.ts.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as storage from '../storage';
import { backupFileName, backupToText, REMINDER_SNOOZE_MS } from '../logic/backup';
import { nowMs, todayLocal } from '../logic/dates';
import { downloadTextFile } from '../fileBackup';
import type { BackupFile, Timestamp } from '../types';
import { BackupContext, type BackupState } from './backup';
import { useAppData } from './useAppData';
import { useAutoBackup } from './useAutoBackup';

export function BackupProvider({ children }: { children: ReactNode }) {
  const { reloadData } = useAppData();
  const [lastBackupAt, setLastBackupAt] = useState<Timestamp | null>(null);
  const [reminderHiddenUntil, setReminderHiddenUntil] = useState<Timestamp | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [last, hidden] = await Promise.all([
        storage.getLastBackupAt(),
        storage.getBackupReminderHiddenUntil(),
      ]);
      if (cancelled) return;
      setLastBackupAt(last);
      setReminderHiddenUntil(hidden);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Records "a backup just succeeded" (manual or auto). */
  const markBackedUp = useCallback(async () => {
    const time = nowMs();
    await storage.saveLastBackupAt(time);
    setLastBackupAt(time);
  }, []);

  const { status, fileName, turnOn, reconnect, turnOff } = useAutoBackup(markBackedUp);

  const exportNow = useCallback(async () => {
    const backup = await storage.exportBackup(nowMs());
    downloadTextFile(backupToText(backup), backupFileName(todayLocal()));
    await markBackedUp();
  }, [markBackedUp]);

  const restore = useCallback(
    async (backup: BackupFile) => {
      await storage.importBackup(backup);
      await reloadData();
    },
    [reloadData],
  );

  const dismissReminder = useCallback(async () => {
    const until = nowMs() + REMINDER_SNOOZE_MS;
    await storage.saveBackupReminderHiddenUntil(until);
    setReminderHiddenUntil(until);
  }, []);

  const value = useMemo<BackupState>(
    () => ({
      lastBackupAt,
      reminderHiddenUntil,
      autoBackup: status,
      autoBackupFileName: fileName,
      exportNow,
      restore,
      dismissReminder,
      turnOnAutoBackup: turnOn,
      reconnectAutoBackup: reconnect,
      turnOffAutoBackup: turnOff,
    }),
    [
      lastBackupAt,
      reminderHiddenUntil,
      status,
      fileName,
      exportNow,
      restore,
      dismissReminder,
      turnOn,
      reconnect,
      turnOff,
    ],
  );

  return <BackupContext.Provider value={value}>{children}</BackupContext.Provider>;
}
