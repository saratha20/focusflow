// "Recently deleted" in the Task Pool, tested through the real app (today = Sun 29 Nov 2026).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { getDeletedTasks, getTasks, moveTaskToBin, saveTasks } from '../../storage';
import type { Task } from '../../types';

const task = (title: string, overrides: Partial<Task> = {}): Task => ({
  id: title,
  title,
  notes: 'Remember the charts',
  category: 'official',
  priority: 'high',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-29',
  deadline: null,
  color: { bg: '#DBEAFE', label: '#2563EB' },
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
  ...overrides,
});

const day = (d: number, hour = 9) => new Date(2026, 10, d, hour).getTime(); // November 2026

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 29, 9, 0));
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
});

afterEach(() => {
  vi.useRealTimers();
});

/** Saves tasks, then moves some to the bin with the given deletion time. */
async function setUp(active: Task[], deleted: [Task, number][]) {
  await saveTasks([...active, ...deleted.map(([t]) => t)]);
  for (const [t, when] of deleted) await moveTaskToBin(t.id, when);
}

async function openBin(poolCount: number) {
  const user = userEvent.setup();
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
  const name = `Task Pool, ${poolCount} task${poolCount === 1 ? '' : 's'}`;
  await user.click(await screen.findByRole('button', { name }));
  const toggle = screen.getByRole('button', { name: /Recently deleted/ });
  return { user, toggle };
}

describe('Recently deleted', () => {
  it('is closed at first; opening it shows each task with its dates', async () => {
    await setUp([task('Gym')], [[task('Client report'), day(27)]]);
    const { user, toggle } = await openBin(1);
    expect(toggle).toHaveTextContent('Recently deleted (1)');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Client report')).not.toBeInTheDocument();

    await user.click(toggle);
    const row = screen.getByText('Client report').closest('li')!;
    expect(row).toHaveTextContent('Official');
    expect(row).toHaveTextContent('Deleted 2 days ago');
    expect(row).toHaveTextContent('Deletes in 28 days');
    expect(screen.getByRole('button', { name: 'Empty bin' })).toBeInTheDocument();
  });

  it('keeps deleted tasks off the board and out of the counts', async () => {
    await setUp([task('Gym')], [[task('Client report'), day(29, 8)]]);
    await openBin(1); // the pool badge counts only "Gym"
    expect(screen.getAllByText('Gym').length).toBeGreaterThan(0);
    expect(screen.queryByText('Client report')).not.toBeInTheDocument();
  });

  it('Restore puts the task back exactly as it was', async () => {
    const report = task('Client report', { category: 'personal', priority: 'low' });
    await setUp([], [[report, day(28)]]);
    const { user, toggle } = await openBin(0);
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Restore Client report' }));

    expect(await screen.findByRole('button', { name: 'Task Pool, 1 task' })).toBeInTheDocument();
    expect(await getTasks()).toEqual([report]);
    expect(screen.queryByRole('button', { name: /Recently deleted/ })).not.toBeInTheDocument();
  });

  it('a restored task planned for a past day rolls over to today as usual', async () => {
    const old = task('Old report', {
      plannedDate: '2026-11-25',
      originalPlannedDate: '2026-11-25',
    });
    await setUp([], [[old, day(25)]]);
    const { user, toggle } = await openBin(0);
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Restore Old report' }));
    await screen.findByRole('button', { name: 'Task Pool, 1 task' });
    const [restored] = await getTasks();
    expect(restored).toMatchObject({
      plannedDate: '2026-11-29',
      originalPlannedDate: '2026-11-25',
      rolloverCount: 4,
    });
  });

  it('"Delete forever" asks first in the app’s own popup', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    await setUp(
      [],
      [
        [task('A'), day(28)],
        [task('B'), day(28)],
      ],
    );
    const { user, toggle } = await openBin(0);
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Delete A forever' }));

    const ask = screen.getByRole('dialog', { name: 'Delete forever?' });
    expect(ask).toHaveTextContent("Delete 'A' forever? This can't be undone.");
    expect(confirmSpy).not.toHaveBeenCalled();
    await user.click(within(ask).getByRole('button', { name: 'Cancel' }));
    expect(await getDeletedTasks()).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Delete A forever' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete forever?' })).getByRole('button', {
        name: 'Delete forever',
      }),
    );
    expect((await getDeletedTasks()).map((d) => d.task.id)).toEqual(['B']);
    expect(screen.getByRole('button', { name: /Recently deleted/ })).toHaveTextContent('(1)');
  });

  it('"Empty bin" asks first, then removes everything in the bin', async () => {
    await setUp(
      [],
      [
        [task('A'), day(28)],
        [task('B'), day(27)],
      ],
    );
    const { user, toggle } = await openBin(0);
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Empty bin' }));
    const ask = screen.getByRole('dialog', { name: 'Empty bin?' });
    expect(ask).toHaveTextContent(
      "Delete all 2 tasks in Recently deleted forever? This can't be undone.",
    );
    await user.click(within(ask).getByRole('button', { name: 'Empty bin' }));
    expect(await getDeletedTasks()).toEqual([]);
    expect(screen.queryByRole('button', { name: /Recently deleted/ })).not.toBeInTheDocument();
  });

  it('"Empty bin" with one task says "Delete 1 task" (not "all 1 task")', async () => {
    await setUp([], [[task('A'), day(28)]]);
    const { user, toggle } = await openBin(0);
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: 'Empty bin' }));
    expect(screen.getByRole('dialog', { name: 'Empty bin?' })).toHaveTextContent(
      "Delete 1 task in Recently deleted forever? This can't be undone.",
    );
  });

  it('removes tasks that have been in the bin for 30 days when the app opens', async () => {
    await setUp(
      [task('Gym')],
      [
        [task('Ancient'), day(29) - 30 * 86400000],
        [task('Fresh'), day(20)],
      ],
    );
    await openBin(1);
    expect(screen.getByRole('button', { name: /Recently deleted/ })).toHaveTextContent('(1)');
    expect((await getDeletedTasks()).map((d) => d.task.id)).toEqual(['Fresh']);
  });
});
