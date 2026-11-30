// "Recently deleted" and the "Protect your tasks" memory in storage.ts.
import { describe, expect, it } from 'vitest';
import {
  deleteFromBinForever,
  exportBackup,
  getAutoBackupNudge,
  getDeletedTasks,
  getTasks,
  importBackup,
  moveTaskToBin,
  restoreTaskFromBin,
  saveAutoBackupNudge,
  saveTask,
  SCHEMA_VERSION,
} from './storage';
import type { Task } from './types';

const task = (id: string): Task => ({
  id,
  title: `Task ${id}`,
  notes: 'notes',
  category: 'personal',
  priority: 'high',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-27',
  deadline: '2026-12-01',
  color: { bg: '#CCFBF1', label: '#0D9488' },
  order: 3,
  subTasks: [
    {
      id: `${id}-1`,
      title: 'Sub',
      plannedDate: null,
      deadline: null,
      done: true,
      completedAt: 4,
      order: 0,
    },
  ],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 1,
});

describe('Recently deleted (bin)', () => {
  it('moving to the bin keeps the whole task, and takes it out of the task list', async () => {
    await saveTask(task('a'));
    await saveTask(task('b'));
    const item = await moveTaskToBin('a', 500);
    expect(item).toEqual({ task: task('a'), deletedAt: 500 });
    expect((await getTasks()).map((t) => t.id)).toEqual(['b']);
    expect(await getDeletedTasks()).toEqual([{ task: task('a'), deletedAt: 500 }]);
  });

  it('restoring puts the task back exactly as it was', async () => {
    await saveTask(task('a'));
    await moveTaskToBin('a', 500);
    expect(await restoreTaskFromBin('a')).toEqual(task('a'));
    expect(await getTasks()).toEqual([task('a')]);
    expect(await getDeletedTasks()).toEqual([]);
  });

  it('"Delete forever" removes only the chosen tasks', async () => {
    await saveTask(task('a'));
    await saveTask(task('b'));
    await moveTaskToBin('a', 1);
    await moveTaskToBin('b', 2);
    await deleteFromBinForever(['a']);
    expect((await getDeletedTasks()).map((d) => d.task.id)).toEqual(['b']);
  });

  it('is included in backups, so restoring a backup brings the bin back', async () => {
    await saveTask(task('a'));
    await moveTaskToBin('a', 500);
    const backup = await exportBackup(1000);
    expect(backup.data.deletedTasks).toEqual([{ task: task('a'), deletedAt: 500 }]);

    localStorage.clear();
    await importBackup(backup);
    expect(await getDeletedTasks()).toEqual([{ task: task('a'), deletedAt: 500 }]);
  });

  it('old backups (from before the bin existed) still import, with an empty bin', async () => {
    await importBackup({
      app: 'focusflow',
      formatVersion: 1,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: 1,
      exportedAtText: '',
      data: { tasks: [task('a')] },
    });
    expect(await getTasks()).toEqual([task('a')]);
    expect(await getDeletedTasks()).toEqual([]);
  });

  it('ignores damaged bin data instead of crashing', async () => {
    localStorage.setItem('focusflow:deletedTasks', JSON.stringify([{ nope: 1 }, 'x']));
    expect(await getDeletedTasks()).toEqual([]);
  });
});

describe('"Protect your tasks" memory', () => {
  it("starts empty, then remembers Later / Don't ask again", async () => {
    expect(await getAutoBackupNudge()).toEqual({ laterUntil: null, neverAsk: false });
    await saveAutoBackupNudge({ laterUntil: 99, neverAsk: false });
    expect(await getAutoBackupNudge()).toEqual({ laterUntil: 99, neverAsk: false });
  });

  it('is a note about this browser, so it is not put in backups', async () => {
    await saveAutoBackupNudge({ laterUntil: null, neverAsk: true });
    expect((await exportBackup(1)).data).not.toHaveProperty('autoBackupNudge');
  });

  it('test mode reads the real choice, but saves into its own copy', async () => {
    await saveAutoBackupNudge({ laterUntil: 99, neverAsk: false });
    window.history.pushState({}, '', '/?today=2026-12-10');
    try {
      expect(await getAutoBackupNudge()).toEqual({ laterUntil: 99, neverAsk: false });
      await saveAutoBackupNudge({ laterUntil: 123, neverAsk: false });
      expect(await getAutoBackupNudge()).toEqual({ laterUntil: 123, neverAsk: false });
    } finally {
      window.history.pushState({}, '', '/');
    }
    expect(await getAutoBackupNudge()).toEqual({ laterUntil: 99, neverAsk: false });
  });
});
