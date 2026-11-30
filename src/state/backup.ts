import { createContext } from 'react';
import type { AutoBackupNudge, AutoBackupStatus, BackupFile, Timestamp } from '../types';

/** Everything about backups that Settings and the board reminder need. */
export interface BackupState {
  /** When the last backup (manual or auto) succeeded, or null if never. */
  lastBackupAt: Timestamp | null;
  /** The reminder banner is hidden until this moment ("Dismiss"). */
  reminderHiddenUntil: Timestamp | null;
  autoBackup: AutoBackupStatus;
  /** True once we know whether auto-backup was already on. */
  autoBackupChecked: boolean;
  /** "Protect your tasks" popup: Later / Don't ask again. Null until loaded. */
  nudge: AutoBackupNudge | null;
  answerNudge: (answer: 'later' | 'never') => Promise<void>;
  /** Name of the auto-backup file, e.g. "focusflow-autobackup.json" (when on or paused). */
  autoBackupFileName: string | null;
  /** Downloads focusflow-backup-YYYY-MM-DD.json. */
  exportNow: () => Promise<void>;
  /** Replaces all data with a (checked) backup and reloads the app's data. */
  restore: (backup: BackupFile) => Promise<void>;
  /** Hides the reminder for one day. */
  dismissReminder: () => Promise<void>;
  /**
   * These three must be called straight from a click (the browser requires it).
   * turnOnAutoBackup returns false if the user pressed Cancel in the save window.
   */
  turnOnAutoBackup: () => Promise<boolean>;
  reconnectAutoBackup: () => Promise<void>;
  turnOffAutoBackup: () => Promise<void>;
}

export const BackupContext = createContext<BackupState | null>(null);
