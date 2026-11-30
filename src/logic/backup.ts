// Backup rules (no React, no storage): checking a backup file, naming it,
// and deciding what "Last backup: …" says and when to show the gentle reminder.
import type { AutoBackupNudge, AutoBackupStatus, BackupFile, LocalDate, Timestamp } from '../types';
import { daysBetween, toLocalDate } from './dates';

/** Bump this if the layout of the backup file itself changes. */
export const BACKUP_FORMAT_VERSION = 1;

/** Show the reminder when the last backup is older than this many days. */
export const REMINDER_AFTER_DAYS = 7;

/** "Dismiss" hides the reminder for this long. */
export const REMINDER_SNOOZE_MS = 24 * 60 * 60 * 1000;

/** Suggested name for the auto-backup file. */
export const AUTO_BACKUP_FILE_NAME = 'focusflow-autobackup.json';

/** e.g. "focusflow-backup-2026-11-29.json" */
export function backupFileName(today: LocalDate): string {
  return `focusflow-backup-${today}.json`;
}

/** Turns a backup into the text that goes into the file (indented so it's readable). */
export function backupToText(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

/** How many tasks a backup holds (active and completed). */
export function backupTaskCount(backup: BackupFile): number {
  const tasks = backup.data.tasks;
  return Array.isArray(tasks) ? tasks.length : 0;
}

export type ParseResult = { ok: true; backup: BackupFile } | { ok: false; error: string };

const NOT_A_BACKUP =
  "This file isn't a FocusFlow backup. Choose a file named like focusflow-backup-….json.";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Checks the text of a chosen file. Returns the backup, or a friendly error message.
 * `appSchemaVersion` is the data version this app understands (a backup from a NEWER
 * app version can't be read safely).
 */
export function parseBackup(text: string, appSchemaVersion: number): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (!isObject(raw) || raw.app !== 'focusflow' || !isObject(raw.data)) {
    return { ok: false, error: NOT_A_BACKUP };
  }
  const { formatVersion, schemaVersion, exportedAt, data } = raw;
  if (
    typeof formatVersion !== 'number' ||
    typeof schemaVersion !== 'number' ||
    typeof exportedAt !== 'number'
  ) {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (formatVersion > BACKUP_FORMAT_VERSION || schemaVersion > appSchemaVersion) {
    return {
      ok: false,
      error:
        'This backup was made by a newer version of FocusFlow. Refresh the page and try again.',
    };
  }
  // The main lists must be lists, otherwise the file was damaged.
  for (const name of ['tasks', 'sessions'] as const) {
    if (name in data && !Array.isArray(data[name])) {
      return { ok: false, error: 'This backup file looks damaged, so it was not imported.' };
    }
  }
  return { ok: true, backup: raw as unknown as BackupFile };
}

/** Whole calendar days since the last backup (0 = today), or null if there never was one. */
export function daysSinceBackup(lastBackupAt: Timestamp | null, today: LocalDate): number | null {
  if (lastBackupAt === null) return null;
  return Math.max(0, daysBetween(toLocalDate(new Date(lastBackupAt)), today));
}

/** "today" · "yesterday" · "3 days ago" · "never" */
export function backupAgeText(lastBackupAt: Timestamp | null, today: LocalDate): string {
  const days = daysSinceBackup(lastBackupAt, today);
  if (days === null) return 'never';
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

interface ReminderInput {
  taskCount: number;
  lastBackupAt: Timestamp | null;
  /** The reminder stays hidden until this moment (set by "Dismiss"). */
  hiddenUntil: Timestamp | null;
  /** Auto-backup is on and working, so a reminder isn't needed. */
  autoBackupOn: boolean;
  today: LocalDate;
  now: Timestamp;
}

/** Show the reminder when there is something to lose and no recent backup. */
export function shouldShowBackupReminder(input: ReminderInput): boolean {
  if (input.taskCount === 0 || input.autoBackupOn) return false;
  if (input.hiddenUntil !== null && input.now < input.hiddenUntil) return false;
  const days = daysSinceBackup(input.lastBackupAt, input.today);
  return days === null || days > REMINDER_AFTER_DAYS;
}

// ---------------------------------------------------------------------------
// "Protect your tasks" popup (asks people to turn on auto-backup)
// ---------------------------------------------------------------------------

/** "Later" asks again after this long. */
export const NUDGE_LATER_MS = 7 * 24 * 60 * 60 * 1000;

interface NudgeInput {
  /** Chrome/Edge on a computer (never phones, Safari, Firefox). */
  browserCanAutoBackup: boolean;
  autoBackup: AutoBackupStatus;
  taskCount: number;
  nudge: AutoBackupNudge;
  /** A ?today= link: only shown to test the 7-day "Later" rule. */
  testMode: boolean;
  now: Timestamp;
}

/**
 * Should the "Protect your tasks" popup appear? (The board also waits until no other popup
 * is open.) Works for existing users too: it only looks at the current state.
 */
export function shouldShowAutoBackupNudge(input: NudgeInput): boolean {
  const { nudge, now } = input;
  if (!input.browserCanAutoBackup || nudge.neverAsk || input.taskCount === 0) return false;
  // Test mode can't turn auto-backup on, so it only shows once a "Later" has run out.
  if (input.testMode) return nudge.laterUntil !== null && now >= nudge.laterUntil;
  if (input.autoBackup !== 'off') return false;
  return nudge.laterUntil === null || now >= nudge.laterUntil;
}
