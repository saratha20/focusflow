import { describe, expect, it, vi } from 'vitest';
import {
  addSession,
  getActiveTimer,
  getSessions,
  saveActiveTimer,
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  StorageError,
  deleteTask,
  getClassifierMemory,
  getCompletedTasks,
  getSettings,
  getTasks,
  getUser,
  initStorage,
  saveClassifierMemory,
  saveSettings,
  saveTask,
  saveTasks,
  saveUser,
} from './storage';
import type { Session, Task } from './types';

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-29',
  deadline: null,
  color: 'sky',
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
  ...overrides,
});

describe('settings', () => {
  it('returns defaults on first visit', async () => {
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('saves and loads settings', async () => {
    await saveSettings({ ...DEFAULT_SETTINGS, focusMode: 'personal', volume: 0.3 });
    const loaded = await getSettings();
    expect(loaded.focusMode).toBe('personal');
    expect(loaded.volume).toBe(0.3);
  });

  it('fills in defaults for settings added in newer versions', async () => {
    localStorage.setItem('focusflow:settings', JSON.stringify({ volume: 0.2 }));
    const loaded = await getSettings();
    expect(loaded.volume).toBe(0.2);
    expect(loaded.soundTheme).toBe(DEFAULT_SETTINGS.soundTheme);
  });

  it('the board view is "cards" by default (also for settings saved before it existed)', async () => {
    expect(DEFAULT_SETTINGS.boardView).toBe('cards');
    localStorage.setItem('focusflow:settings', JSON.stringify({ focusMode: 'personal' }));
    expect((await getSettings()).boardView).toBe('cards');
    await saveSettings({ ...(await getSettings()), boardView: 'list' });
    expect((await getSettings()).boardView).toBe('list');
  });

  it('falls back to defaults if saved data is damaged', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('focusflow:settings', '{not json');
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('theme is Pastel and the sticky-note look is off by default (also for older settings)', async () => {
    expect(DEFAULT_SETTINGS.theme).toBe('pastel');
    expect(DEFAULT_SETTINGS.stickyNoteLook).toBe(false);
    localStorage.setItem('focusflow:settings', JSON.stringify({ volume: 0.2 }));
    expect(await getSettings()).toMatchObject({ theme: 'pastel', stickyNoteLook: false });
    await saveSettings({ ...(await getSettings()), theme: 'vibrant', stickyNoteLook: true });
    expect(await getSettings()).toMatchObject({ theme: 'vibrant', stickyNoteLook: true });
  });

  it('a damaged theme value falls back to Pastel', async () => {
    localStorage.setItem(
      'focusflow:settings',
      JSON.stringify({ theme: 'neon', stickyNoteLook: 'yes' }),
    );
    expect(await getSettings()).toMatchObject({ theme: 'pastel', stickyNoteLook: false });
  });
});

describe('user', () => {
  it('is null on first visit', async () => {
    expect(await getUser()).toBeNull();
  });

  it('saves and loads the user', async () => {
    await saveUser({ name: 'Priya', onboardedAt: 1000 });
    expect(await getUser()).toEqual({ name: 'Priya', onboardedAt: 1000 });
  });

  it('treats a user with an empty name as not set up', async () => {
    localStorage.setItem('focusflow:user', JSON.stringify({ name: '  ', onboardedAt: 1 }));
    expect(await getUser()).toBeNull();
  });
});

describe('initStorage', () => {
  it('records the data version', async () => {
    await initStorage();
    expect(localStorage.getItem('focusflow:schemaVersion')).toBe(String(SCHEMA_VERSION));
  });
});

describe('when storage is full', () => {
  it('throws a friendly StorageError', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    await expect(saveUser({ name: 'Priya', onboardedAt: 1 })).rejects.toBeInstanceOf(StorageError);
    spy.mockRestore();
  });
});

describe('tasks', () => {
  it('starts empty', async () => {
    expect(await getTasks()).toEqual([]);
  });

  it('adds new tasks and updates existing ones by id', async () => {
    await saveTask(task('a'));
    await saveTask(task('b'));
    await saveTask(task('a', { title: 'Renamed' }));
    const tasks = await getTasks();
    expect(tasks.map((t) => t.title)).toEqual(['Renamed', 'Task b']);
  });

  it('saves several tasks at once', async () => {
    await saveTasks([task('a'), task('b'), task('c')]);
    expect(await getTasks()).toHaveLength(3);
  });

  it('deletes a task', async () => {
    await saveTasks([task('a'), task('b')]);
    await deleteTask('a');
    expect((await getTasks()).map((t) => t.id)).toEqual(['b']);
  });

  it('lists completed tasks newest first', async () => {
    await saveTasks([
      task('old', { status: 'completed', completedAt: 100 }),
      task('active'),
      task('new', { status: 'completed', completedAt: 200 }),
    ]);
    expect((await getCompletedTasks()).map((t) => t.id)).toEqual(['new', 'old']);
  });

  it('ignores damaged task data', async () => {
    localStorage.setItem('focusflow:tasks', '{"oops": true}');
    expect(await getTasks()).toEqual([]);
  });
});

describe('classifier memory', () => {
  it('starts empty, then saves and loads', async () => {
    expect(await getClassifierMemory()).toEqual({});
    await saveClassifierMemory({ dentist: { personal: 1, official: 0 } });
    expect(await getClassifierMemory()).toEqual({ dentist: { personal: 1, official: 0 } });
  });
});

describe('test mode (?today=… links)', () => {
  it('keeps its own separate data, so real tasks are never changed', async () => {
    await saveTask(task('real'));
    window.history.pushState({}, '', '/?today=2026-12-02');
    try {
      expect(await getTasks()).toEqual([]); // test mode starts empty
      await saveTask(task('pretend'));
      expect(localStorage.getItem('focusflow-test:tasks')).toContain('pretend');
    } finally {
      window.history.pushState({}, '', '/');
    }
    expect((await getTasks()).map((t) => t.id)).toEqual(['real']);
  });
});

describe('upgrading saved data to version 2 (priority)', () => {
  it('gives existing tasks Medium priority, and keeps everything else', async () => {
    const { priority: _drop, ...oldTask } = task('old'); // a task saved before priorities existed
    void _drop;
    localStorage.setItem('focusflow:schemaVersion', '1');
    localStorage.setItem('focusflow:tasks', JSON.stringify([oldTask]));

    await initStorage();

    const raw = JSON.parse(localStorage.getItem('focusflow:tasks')!);
    expect(raw[0]).toEqual({ ...oldTask, priority: 'medium' });
    expect(localStorage.getItem('focusflow:schemaVersion')).toBe(String(SCHEMA_VERSION));
  });

  it('does not change tasks that already have a priority', async () => {
    localStorage.setItem('focusflow:schemaVersion', '1');
    localStorage.setItem('focusflow:tasks', JSON.stringify([task('h', { priority: 'high' })]));
    await initStorage();
    expect((await getTasks())[0]!.priority).toBe('high');
  });

  it('treats a task without a priority as Medium when reading', async () => {
    const { priority: _drop, ...oldTask } = task('x');
    void _drop;
    localStorage.setItem('focusflow:tasks', JSON.stringify([oldTask]));
    expect((await getTasks())[0]!.priority).toBe('medium');
  });
});

describe('upgrading saved data to version 4 (task colours saved as names)', () => {
  const old = (id: string, bg: string, label: string) =>
    ({ ...task(id), color: { bg, label } }) as unknown as Task;

  it('turns every old hex colour into its matching name, and keeps everything else', async () => {
    const saved = [
      old('teal', '#CCFBF1', '#0D9488'),
      old('sky', '#E0F2FE', '#0284C7'),
      old('pink', '#FCE7F3', '#DB2777'),
      old('blue', '#DBEAFE', '#2563EB'),
      old('violet', '#EDE9FE', '#7C3AED'),
      old('rose', '#FFE4E6', '#E11D48'),
      old('green', '#DCFCE7', '#16A34A'),
    ];
    localStorage.setItem('focusflow:schemaVersion', '3');
    localStorage.setItem('focusflow:tasks', JSON.stringify(saved));

    await initStorage();

    const raw = JSON.parse(localStorage.getItem('focusflow:tasks')!) as Task[];
    expect(raw.map((t) => [t.id, t.color])).toEqual([
      ['teal', 'teal'],
      ['sky', 'sky'],
      ['pink', 'pink'],
      ['blue', 'sky'],
      ['violet', 'lavender'],
      ['rose', 'rose'],
      ['green', 'mint'],
    ]);
    expect(raw[3]).toEqual({ ...saved[3], color: 'sky' });
    expect(localStorage.getItem('focusflow:schemaVersion')).toBe('4');
  });

  it('also converts tasks in "Recently deleted"', async () => {
    localStorage.setItem('focusflow:schemaVersion', '3');
    localStorage.setItem(
      'focusflow:deletedTasks',
      JSON.stringify([{ task: old('gone', '#EDE9FE', '#7C3AED'), deletedAt: 5 }]),
    );
    await initStorage();
    const raw = JSON.parse(localStorage.getItem('focusflow:deletedTasks')!);
    expect(raw).toEqual([{ task: { ...task('gone'), color: 'lavender' }, deletedAt: 5 }]);
  });

  it('reading never hands out a hex colour, even before the upgrade ran', async () => {
    localStorage.setItem('focusflow:tasks', JSON.stringify([old('x', '#DCFCE7', '#16A34A')]));
    expect((await getTasks())[0]!.color).toBe('mint');
  });
});

describe('work sessions and the running timer', () => {
  const at = (day: number, hour: number) => new Date(2026, 10, day, hour).getTime();
  const session = (id: string, start: number, end: number): Session => ({
    id,
    taskId: 't1',
    subTaskId: null,
    taskTitle: 'Report',
    subTaskTitle: null,
    category: 'official',
    start,
    end,
  });

  it('starts with no sessions and no timer', async () => {
    expect(await getSessions()).toEqual([]);
    expect(await getActiveTimer()).toBeNull();
  });

  it('saves sessions and returns them oldest first', async () => {
    await addSession(session('b', at(29, 10), at(29, 11)));
    await addSession(session('a', at(29, 8), at(29, 9)));
    expect((await getSessions()).map((s) => s.id)).toEqual(['a', 'b']);
  });

  it('can return only the sessions touching some days (midnight-crossing ones count for both)', async () => {
    await addSession(session('28th', at(28, 9), at(28, 10)));
    await addSession(session('overnight', at(28, 23), at(29, 1)));
    await addSession(session('30th', at(30, 9), at(30, 10)));
    const day29 = await getSessions('2026-11-29', '2026-11-29');
    expect(day29.map((s) => s.id)).toEqual(['overnight']);
    const both = await getSessions('2026-11-28', '2026-11-29');
    expect(both.map((s) => s.id)).toEqual(['28th', 'overnight']);
  });

  it('saves, reloads and clears the running timer', async () => {
    const timer = {
      taskId: 't1',
      subTaskId: null,
      status: 'running' as const,
      segmentStart: 5,
      runStartedAt: 5,
    };
    await saveActiveTimer(timer);
    expect(await getActiveTimer()).toEqual(timer);
    await saveActiveTimer(null);
    expect(await getActiveTimer()).toBeNull();
  });
});
