import { describe, expect, it } from 'vitest';
import {
  BACKUP_FORMAT_VERSION,
  backupAgeText,
  backupFileName,
  backupTaskCount,
  backupToText,
  daysSinceBackup,
  NUDGE_LATER_MS,
  parseBackup,
  shouldShowAutoBackupNudge,
  shouldShowBackupReminder,
} from './backup';
import type { BackupFile } from '../types';

const at = (day: number, hour = 12) => new Date(2026, 10, day, hour).getTime(); // November 2026

const backup = (overrides: Partial<BackupFile> = {}): BackupFile => ({
  app: 'focusflow',
  formatVersion: BACKUP_FORMAT_VERSION,
  schemaVersion: 2,
  exportedAt: at(29),
  exportedAtText: new Date(at(29)).toISOString(),
  data: { tasks: [{ id: 'a' }, { id: 'b' }], settings: { volume: 0.5 } },
  ...overrides,
});

describe('backupFileName', () => {
  it('puts the date in the name', () => {
    expect(backupFileName('2026-11-29')).toBe('focusflow-backup-2026-11-29.json');
  });
});

describe('parseBackup', () => {
  it('accepts a real backup (and reads back exactly what was written)', () => {
    const original = backup();
    const result = parseBackup(backupToText(original), 2);
    expect(result).toEqual({ ok: true, backup: original });
  });

  it('accepts backups from an older data version (they are upgraded on import)', () => {
    expect(parseBackup(backupToText(backup({ schemaVersion: 1 })), 2).ok).toBe(true);
  });

  it.each([
    ['not JSON at all', 'hello'],
    ['another app', JSON.stringify({ ...backup(), app: 'otherapp' })],
    ['a plain list', '[1,2,3]'],
    ['no data', JSON.stringify({ ...backup(), data: undefined })],
    ['no export time', JSON.stringify({ ...backup(), exportedAt: 'yesterday' })],
  ])('rejects %s with a friendly message', (_name, text) => {
    const result = parseBackup(text, 2);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/isn't a FocusFlow backup/);
  });

  it('rejects a backup made by a newer version', () => {
    const result = parseBackup(backupToText(backup({ schemaVersion: 3 })), 2);
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/newer version/) });
    const newerFormat = parseBackup(
      backupToText(backup({ formatVersion: BACKUP_FORMAT_VERSION + 1 })),
      2,
    );
    expect(newerFormat.ok).toBe(false);
  });

  it('rejects a damaged backup where tasks is not a list', () => {
    const result = parseBackup(backupToText(backup({ data: { tasks: 'oops' } })), 2);
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/damaged/) });
  });
});

describe('backupTaskCount', () => {
  it('counts the tasks, or 0 when there are none', () => {
    expect(backupTaskCount(backup())).toBe(2);
    expect(backupTaskCount(backup({ data: {} }))).toBe(0);
  });
});

describe('backup age', () => {
  it('counts calendar days, not 24-hour blocks', () => {
    expect(daysSinceBackup(null, '2026-11-29')).toBeNull();
    expect(daysSinceBackup(at(29, 1), '2026-11-29')).toBe(0);
    expect(daysSinceBackup(at(28, 23), '2026-11-29')).toBe(1);
    expect(daysSinceBackup(at(20), '2026-11-29')).toBe(9);
  });

  it('says today / yesterday / N days ago / never', () => {
    expect(backupAgeText(null, '2026-11-29')).toBe('never');
    expect(backupAgeText(at(29), '2026-11-29')).toBe('today');
    expect(backupAgeText(at(28), '2026-11-29')).toBe('yesterday');
    expect(backupAgeText(at(21), '2026-11-29')).toBe('8 days ago');
  });

  it('never shows a negative age (e.g. a backup made on a pretend future date)', () => {
    expect(backupAgeText(at(30), '2026-11-29')).toBe('today');
  });
});

describe('shouldShowBackupReminder', () => {
  const base = {
    taskCount: 3,
    lastBackupAt: null,
    hiddenUntil: null,
    autoBackupOn: false,
    today: '2026-11-29',
    now: at(29),
  };

  it('shows when there are tasks and no backup yet', () => {
    expect(shouldShowBackupReminder(base)).toBe(true);
  });

  it('does not show without tasks (nothing to lose)', () => {
    expect(shouldShowBackupReminder({ ...base, taskCount: 0 })).toBe(false);
  });

  it('shows only when the last backup is MORE than 7 days old', () => {
    expect(shouldShowBackupReminder({ ...base, lastBackupAt: at(22) })).toBe(false); // 7 days
    expect(shouldShowBackupReminder({ ...base, lastBackupAt: at(21) })).toBe(true); // 8 days
  });

  it('stays hidden for a day after Dismiss', () => {
    const hiddenUntil = at(29) + 24 * 60 * 60 * 1000;
    expect(shouldShowBackupReminder({ ...base, hiddenUntil })).toBe(false);
    expect(shouldShowBackupReminder({ ...base, hiddenUntil, now: hiddenUntil + 1 })).toBe(true);
  });

  it('does not nag while auto-backup is on', () => {
    expect(shouldShowBackupReminder({ ...base, autoBackupOn: true })).toBe(false);
  });
});

describe('shouldShowAutoBackupNudge ("Protect your tasks")', () => {
  const base = {
    browserCanAutoBackup: true,
    autoBackup: 'off' as const,
    taskCount: 1,
    nudge: { laterUntil: null, neverAsk: false },
    testMode: false,
    now: at(29),
  };

  it('shows for anyone with tasks while auto-backup is off (new and existing users)', () => {
    expect(shouldShowAutoBackupNudge(base)).toBe(true);
  });

  it('never shows where auto-backup is impossible (phones, Safari, Firefox)', () => {
    expect(shouldShowAutoBackupNudge({ ...base, browserCanAutoBackup: false })).toBe(false);
    expect(shouldShowAutoBackupNudge({ ...base, autoBackup: 'unsupported' })).toBe(false);
  });

  it('does not show without tasks, or when auto-backup is on or paused', () => {
    expect(shouldShowAutoBackupNudge({ ...base, taskCount: 0 })).toBe(false);
    expect(shouldShowAutoBackupNudge({ ...base, autoBackup: 'on' })).toBe(false);
    expect(shouldShowAutoBackupNudge({ ...base, autoBackup: 'paused' })).toBe(false);
  });

  it('"Later" waits 7 days; "Don\'t ask again" never asks again', () => {
    const later = { laterUntil: at(29) + NUDGE_LATER_MS, neverAsk: false };
    expect(shouldShowAutoBackupNudge({ ...base, nudge: later })).toBe(false);
    expect(shouldShowAutoBackupNudge({ ...base, nudge: later, now: later.laterUntil })).toBe(true);
    const never = { laterUntil: null, neverAsk: true };
    expect(shouldShowAutoBackupNudge({ ...base, nudge: never, now: at(29) + 1e12 })).toBe(false);
  });

  it('in test mode, shows only to test an expired "Later"', () => {
    const testMode = { ...base, testMode: true, autoBackup: 'unsupported' as const };
    expect(shouldShowAutoBackupNudge(testMode)).toBe(false);
    const later = { laterUntil: at(29) + NUDGE_LATER_MS, neverAsk: false };
    expect(shouldShowAutoBackupNudge({ ...testMode, nudge: later })).toBe(false);
    expect(
      shouldShowAutoBackupNudge({ ...testMode, nudge: later, now: later.laterUntil + 1 }),
    ).toBe(true);
  });
});
