// Backup export/import in storage.ts. The most important check: Export → clear → Import
// gives back exactly the same data.
import { describe, expect, it, vi } from 'vitest';
import {
  addSession,
  exportBackup,
  getBackupReminderHiddenUntil,
  getLastBackupAt,
  getTasks,
  importBackup,
  initStorage,
  onDataChange,
  saveActiveTimer,
  saveBackupReminderHiddenUntil,
  saveClassifierMemory,
  saveLastBackupAt,
  saveSettings,
  saveTask,
  saveUser,
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
} from './storage';
import { backupToText, parseBackup } from './logic/backup';
import type { Task } from './types';

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  notes: 'some notes',
  category: 'official',
  priority: 'high',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-27',
  deadline: '2026-12-01',
  color: 'sky',
  order: 2,
  subTasks: [
    {
      id: `${id}-s1`,
      title: 'Sub-task',
      plannedDate: null,
      deadline: null,
      done: true,
      completedAt: 5,
      order: 0,
    },
  ],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 2,
  ...overrides,
});

/** Every real FocusFlow item in localStorage, as { key: text }. */
function snapshot(): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith('focusflow:')) result[k] = localStorage.getItem(k)!;
  }
  return result;
}

async function fillWithData() {
  await initStorage();
  await saveUser({ name: 'Priya', onboardedAt: 7 });
  await saveSettings({ ...DEFAULT_SETTINGS, volume: 0.3, focusMode: 'personal' });
  await saveTask(task('a'));
  await saveTask(task('b', { status: 'completed', completedAt: 9, category: 'personal' }));
  await saveClassifierMemory({ gym: { personal: 2, official: 0 } });
  await addSession({
    id: 's1',
    taskId: 'a',
    subTaskId: null,
    taskTitle: 'Task a',
    subTaskTitle: null,
    category: 'official',
    start: 100,
    end: 200,
  });
  await saveActiveTimer({
    taskId: 'a',
    subTaskId: null,
    status: 'paused',
    segmentStart: null,
    runStartedAt: 150,
  });
}

describe('exportBackup', () => {
  it('includes every saved item, the app name, versions and the export time', async () => {
    await fillWithData();
    const now = new Date(2026, 10, 29, 14, 5).getTime();
    const backup = await exportBackup(now);
    expect(backup.app).toBe('focusflow');
    expect(backup.formatVersion).toBe(1);
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION);
    expect(backup.exportedAt).toBe(now);
    expect(backup.exportedAtText).toBe(new Date(now).toISOString());
    expect(Object.keys(backup.data).sort()).toEqual(
      ['activeTimer', 'classifier', 'sessions', 'settings', 'tasks', 'user'].sort(),
    );
  });

  it('includes the "Cards | List" board view (it is part of settings)', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, boardView: 'list' });
    const backup = await exportBackup(1);
    expect(backup.data.settings).toMatchObject({ boardView: 'list' });
  });

  it('includes the Appearance choices (theme and sticky-note look are part of settings)', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, theme: 'vibrant', stickyNoteLook: true });
    const backup = await exportBackup(1);
    expect(backup.data.settings).toMatchObject({ theme: 'vibrant', stickyNoteLook: true });
  });

  it('includes data added in future versions automatically (any focusflow: item)', async () => {
    localStorage.setItem('focusflow:habits', JSON.stringify([{ id: 'h1' }]));
    expect((await exportBackup(1)).data.habits).toEqual([{ id: 'h1' }]);
  });

  it('never includes test-mode (?today=) data or this browser’s backup notes', async () => {
    await saveTask(task('real'));
    await saveLastBackupAt(5);
    await saveBackupReminderHiddenUntil(6);
    localStorage.setItem('focusflow-test:tasks', JSON.stringify([task('pretend')]));
    const backup = await exportBackup(1);
    expect(JSON.stringify(backup)).not.toContain('pretend');
    expect(backup.data).not.toHaveProperty('lastBackupAt');
    expect(backup.data).not.toHaveProperty('backupReminderHiddenUntil');
  });
});

describe('importBackup', () => {
  it('Export → clear storage → Import gives back exactly the same data', async () => {
    await fillWithData();
    const before = snapshot();
    const fileText = backupToText(await exportBackup(123)); // what goes into the file

    localStorage.clear(); // like "Clear cookies and other site data"
    expect(snapshot()).toEqual({});

    const parsed = parseBackup(fileText, SCHEMA_VERSION);
    if (!parsed.ok) throw new Error(parsed.error);
    await importBackup(parsed.backup);

    expect(snapshot()).toEqual(before);
  });

  it('replaces everything: data not in the backup is removed', async () => {
    await saveTask(task('old'));
    await saveClassifierMemory({ office: { personal: 0, official: 3 } });
    await importBackup({
      app: 'focusflow',
      formatVersion: 1,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: 1,
      exportedAtText: '',
      data: { tasks: [task('new')] },
    });
    expect((await getTasks()).map((t) => t.id)).toEqual(['new']);
    expect(localStorage.getItem('focusflow:classifier')).toBeNull();
  });

  it('keeps this browser’s "last backup" notes and leaves test-mode data alone', async () => {
    await saveLastBackupAt(5);
    await saveBackupReminderHiddenUntil(6);
    localStorage.setItem('focusflow-test:tasks', '[]');
    await importBackup({
      app: 'focusflow',
      formatVersion: 1,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: 1,
      exportedAtText: '',
      data: { lastBackupAt: 999 },
    });
    expect(await getLastBackupAt()).toBe(5);
    expect(await getBackupReminderHiddenUntil()).toBe(6);
    expect(localStorage.getItem('focusflow-test:tasks')).toBe('[]');
  });

  it('upgrades an old backup (tasks without priority become Medium)', async () => {
    const { priority: _drop, ...oldTask } = task('old');
    void _drop;
    await importBackup({
      app: 'focusflow',
      formatVersion: 1,
      schemaVersion: 1,
      exportedAt: 1,
      exportedAtText: '',
      data: { tasks: [oldTask] },
    });
    expect(JSON.parse(localStorage.getItem('focusflow:tasks')!)[0].priority).toBe('medium');
    expect(localStorage.getItem('focusflow:schemaVersion')).toBe(String(SCHEMA_VERSION));
  });

  it('converts an old backup’s hex task colours to names, the same way as saved data', async () => {
    const withHex = (id: string, bg: string, label: string) => ({
      ...task(id),
      color: { bg, label },
    });
    await importBackup({
      app: 'focusflow',
      formatVersion: 1,
      schemaVersion: 3,
      exportedAt: 1,
      exportedAtText: '',
      data: {
        tasks: [withHex('a', '#DBEAFE', '#2563EB'), withHex('b', '#DCFCE7', '#16A34A')],
        deletedTasks: [{ task: withHex('c', '#EDE9FE', '#7C3AED'), deletedAt: 1 }],
      },
    });
    const tasks = JSON.parse(localStorage.getItem('focusflow:tasks')!) as Task[];
    expect(tasks.map((t) => t.color)).toEqual(['sky', 'mint']);
    const bin = JSON.parse(localStorage.getItem('focusflow:deletedTasks')!);
    expect(bin[0].task.color).toBe('lavender');
  });
});

describe('onDataChange (used by auto-backup)', () => {
  it('fires when data changes, but not for the "last backup" notes', async () => {
    const listener = vi.fn();
    const stop = onDataChange(listener);
    await saveTask(task('a'));
    expect(listener).toHaveBeenCalledTimes(1);
    await saveLastBackupAt(5);
    await saveBackupReminderHiddenUntil(6);
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    await saveTask(task('b'));
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
