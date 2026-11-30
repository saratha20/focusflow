// Shares backup information and actions (export, restore, reminder, auto-backup)
// with Settings and the board. All saving still goes through storage.ts.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as storage from '../storage';
import { backupFileName, backupToText, NUDGE_LATER_MS, REMINDER_SNOOZE_MS } from '../logic/backup';
import { nowMs, todayLocal } from '../logic/dates';
import { downloadTextFile } from '../fileBackup';
import type { AutoBackupNudge, BackupFile, Timestamp } from '../types';
import { BackupContext, type BackupState } from './backup';
import { useAppData } from './useAppData';
import { useAutoBackup } from './useAutoBackup';
import { useNotice } from './useNotice';

export function BackupProvider({ children }: { children: ReactNode }) {
  const { reloadData } = useAppData();
  const [lastBackupAt, setLastBackupAt] = useState<Timestamp | null>(null);
  const [reminderHiddenUntil, setReminderHiddenUntil] = useState<Timestamp | null>(null);
  const [nudge, setNudge] = useState<AutoBackupNudge | null>(null);
  // "Backup restored" is shown by NoticeProvider (above this one), so it still shows after
  // restoring from the welcome screen (which disappears once the data is back).
  const showNotice = useNotice();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [last, hidden, savedNudge] = await Promise.all([
        storage.getLastBackupAt(),
        storage.getBackupReminderHiddenUntil(),
        storage.getAutoBackupNudge(),
      ]);
      if (cancelled) return;
      setNudge(savedNudge);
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

  const { status, checked, fileName, turnOn, reconnect, turnOff } = useAutoBackup(markBackedUp);

  const exportNow = useCallback(async () => {
    const backup = await storage.exportBackup(nowMs());
    downloadTextFile(backupToText(backup), backupFileName(todayLocal()));
    await markBackedUp();
  }, [markBackedUp]);

  const restore = useCallback(
    async (backup: BackupFile) => {
      await storage.importBackup(backup);
      // The data now matches the backup file, so "Last backup" is when that file was made
      // (unless this browser already has a newer backup on record).
      const previous = await storage.getLastBackupAt();
      const last = Math.max(previous ?? 0, backup.exportedAt);
      await storage.saveLastBackupAt(last);
      setLastBackupAt(last);
      await reloadData();
      showNotice({ message: 'Backup restored' });
    },
    [reloadData, showNotice],
  );

  const dismissReminder = useCallback(async () => {
    const until = nowMs() + REMINDER_SNOOZE_MS;
    await storage.saveBackupReminderHiddenUntil(until);
    setReminderHiddenUntil(until);
  }, []);

  /** "Later" = ask again in 7 days; "never" = Don't ask again (Settings still has the option). */
  const answerNudge = useCallback(async (answer: 'later' | 'never') => {
    const next: AutoBackupNudge =
      answer === 'never'
        ? { laterUntil: null, neverAsk: true }
        : { laterUntil: nowMs() + NUDGE_LATER_MS, neverAsk: false };
    await storage.saveAutoBackupNudge(next);
    setNudge(next);
  }, []);

  const value = useMemo<BackupState>(
    () => ({
      lastBackupAt,
      reminderHiddenUntil,
      autoBackup: status,
      autoBackupChecked: checked,
      nudge,
      answerNudge,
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
      checked,
      nudge,
      answerNudge,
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
