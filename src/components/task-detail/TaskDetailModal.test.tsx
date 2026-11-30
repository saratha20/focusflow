// Clicks through the real app: open the Task Pool, click a task, edit it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { createTask } from '../../logic/tasks';
import { TASK_COLOR_NAMES } from '../../logic/colors';
import { getClassifierMemory, getDeletedTasks, getTasks, saveTasks } from '../../storage';
import type { Task } from '../../types';

let report: Task;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 29, 9, 0));
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
  report = createTask(
    {
      title: 'Prepare client report',
      plannedDate: '2026-11-29',
      deadline: '2026-12-02',
      category: 'official',
      priority: 'medium',
      subTasks: [
        { title: 'Collect sales data', plannedDate: null, deadline: null },
        { title: 'Build charts', plannedDate: null, deadline: null },
      ],
    },
    { now: 1, existing: [] },
  );
  report.subTasks[0]!.done = true;
  await saveTasks([report]);
});

afterEach(() => {
  vi.useRealTimers();
});

async function openEditPopup() {
  const user = userEvent.setup();
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
  await user.click(await screen.findByRole('button', { name: 'Task Pool, 1 task' }));
  await user.click(screen.getByRole('button', { name: 'Open Prepare client report' }));
  const dialog = screen.getByRole('dialog', { name: 'Task details' });
  return { user, dialog };
}

describe('Task details popup', () => {
  it('opens when a task in the Task Pool is clicked, filled in with the task', async () => {
    const { dialog } = await openEditPopup();
    expect(within(dialog).getByLabelText('Name')).toHaveValue('Prepare client report');
    expect(within(dialog).getByLabelText(/Planned day/)).toHaveValue('2026-11-29');
    expect(within(dialog).getByLabelText(/^Last day/)).toHaveValue('2026-12-02');
    expect(within(dialog).getByRole('button', { name: 'Official' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(dialog).getByLabelText('Sub-task 1 name')).toHaveValue('Collect sales data');
    expect(within(dialog).getByText('✓ Done')).toBeInTheDocument();
  });

  it('saves name, dates and category, keeps the first planned date, and teaches the classifier', async () => {
    const { user, dialog } = await openEditPopup();
    const name = within(dialog).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Prepare family budget');
    fireEvent.change(within(dialog).getByLabelText(/Planned day/), {
      target: { value: '2026-11-30' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Personal' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    // Back in the Task Pool, showing the new values
    expect(await screen.findByText('Prepare family budget')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Task details' })).not.toBeInTheDocument();

    const [saved] = await getTasks();
    expect(saved).toMatchObject({
      title: 'Prepare family budget',
      category: 'personal',
      plannedDate: '2026-11-30',
      originalPlannedDate: '2026-11-29',
    });
    expect((await getClassifierMemory()).budget).toEqual({ personal: 1, official: 0 });
  });

  it('edits, adds, reorders and removes sub-tasks', async () => {
    const { user, dialog } = await openEditPopup();
    await user.click(within(dialog).getByRole('button', { name: '+ Add sub-task' }));
    await user.type(within(dialog).getByLabelText('Sub-task 3 name'), 'Write summary');
    await user.click(within(dialog).getByRole('button', { name: 'Move sub-task 3 up' }));
    await user.click(within(dialog).getByRole('button', { name: 'Remove sub-task 3' })); // Build charts
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('region', { name: 'Today' });

    const [saved] = await getTasks();
    expect(saved!.subTasks.map((s) => [s.title, s.done])).toEqual([
      ['Collect sales data', true],
      ['Write summary', false],
    ]);
  });

  it('uses the same date checks as the wizard and saves nothing when one fails', async () => {
    const { user, dialog } = await openEditPopup();

    fireEvent.change(within(dialog).getByLabelText(/^Last day/), {
      target: { value: '2026-11-28' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent("can't be before the planned day");

    fireEvent.change(within(dialog).getByLabelText(/^Last day/), {
      target: { value: '2026-12-02' },
    });
    fireEvent.change(within(dialog).getByLabelText('Sub-task 2 Last day (optional)'), {
      target: { value: '2026-12-05' },
    });
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      "Sub-task 2: A sub-task's last day can't be after the main task's last day",
    );

    await user.clear(within(dialog).getByLabelText('Name'));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('The task needs a name.');

    expect((await getTasks())[0]).toEqual(report); // nothing was saved
  });

  it('shows the 8 sticky-note colours as named dots, with the current one chosen', async () => {
    const { user, dialog } = await openEditPopup();
    const group = within(dialog).getByRole('group', { name: 'Card colour' });
    const dots = within(group).getAllByRole('radio');
    expect(dots.map((d) => d.getAttribute('aria-label'))).toEqual([
      'Lemon',
      'Peach',
      'Pink',
      'Rose',
      'Lavender',
      'Mint',
      'Teal',
      'Sky',
    ]);
    expect(dots.filter((d) => (d as HTMLInputElement).checked)).toHaveLength(1);
    expect(
      within(group).getByRole('radio', { name: TASK_COLOR_NAMES[report.color] }),
    ).toBeChecked();

    await user.click(within(group).getByRole('radio', { name: 'Peach' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect((await getTasks())[0]!.color).toBe('peach'); // saved as a name, not hex values
  });

  it('Cancel closes without saving and goes back to the Task Pool', async () => {
    const { user, dialog } = await openEditPopup();
    await user.type(within(dialog).getByLabelText('Name'), ' CHANGED');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('dialog', { name: 'Task Pool' })).toBeInTheDocument();
    expect((await getTasks())[0]!.title).toBe('Prepare client report');
  });

  it('also opens when clicking elsewhere on the task card', async () => {
    const user = userEvent.setup();
    render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Task Pool, 1 task' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Task Pool' })).getByText('Due 2 Dec'),
    );
    expect(screen.getByRole('dialog', { name: 'Task details' })).toBeInTheDocument();
  });
});

describe('Delete task', () => {
  it('asks for confirmation inside the app, and Cancel keeps the task', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    const { user, dialog } = await openEditPopup();

    // Delete is on the left, before Cancel and Save
    const buttons = within(dialog)
      .getAllByRole('button')
      .map((b) => b.textContent);
    expect(buttons.slice(-3)).toEqual(['Delete task', 'Cancel', 'Save changes']);

    await user.click(within(dialog).getByRole('button', { name: 'Delete task' }));
    const question = screen.getByRole('group', {
      name: 'Move this task to Recently deleted? You can restore it for 30 days.',
    });
    expect(confirmSpy).not.toHaveBeenCalled(); // no browser pop-up
    expect(within(question).getByRole('button', { name: 'Cancel' })).toHaveFocus(); // safe default

    await user.click(within(question).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Prepare client report');
    expect(await getTasks()).toHaveLength(1);
  });

  it('Delete moves the task to Recently deleted, and the pool count updates', async () => {
    const { user, dialog } = await openEditPopup();
    await user.click(within(dialog).getByRole('button', { name: 'Delete task' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    // Back in the Task Pool, now empty, and the badge says 0
    expect(await screen.findByText(/Your pool is empty/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Task Pool, 0 tasks' })).toBeInTheDocument();
    expect(await getTasks()).toEqual([]);
    // …but nothing is lost: it waits in the bin with its sub-tasks.
    const [binItem] = await getDeletedTasks();
    expect(binItem!.task).toEqual(report);
    expect(screen.getByRole('button', { name: /Recently deleted \(1\)/ })).toBeInTheDocument();
  });

  it('shows "Task deleted · Undo", and Undo brings the task back exactly as it was', async () => {
    const { user, dialog } = await openEditPopup();
    await user.click(within(dialog).getByRole('button', { name: 'Delete task' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    const toast = await screen.findByText(/Task deleted/);
    await user.click(within(toast).getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Task Pool, 1 task' })).toBeInTheDocument();
    expect(await getTasks()).toEqual([report]);
    expect(await getDeletedTasks()).toEqual([]);
  });

  it('keeps unsaved edits when the delete is cancelled', async () => {
    const { user, dialog } = await openEditPopup();
    await user.type(within(dialog).getByLabelText('Name'), ' v2');
    await user.click(within(dialog).getByRole('button', { name: 'Delete task' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Prepare client report v2');
  });
});

describe('red error message', () => {
  it('disappears as soon as the dates become valid, without clicking Save again', async () => {
    const { user, dialog } = await openEditPopup();
    const lastDay = within(dialog).getByLabelText(/^Last day/);

    fireEvent.change(lastDay, { target: { value: '2026-11-28' } });
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument(); // not before trying to save
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent("can't be before the planned day");

    fireEvent.change(lastDay, { target: { value: '2026-11-27' } }); // still wrong → stays
    expect(within(dialog).getByRole('alert')).toBeInTheDocument();

    fireEvent.change(lastDay, { target: { value: '2026-11-30' } }); // fixed → gone
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('also clears for sub-task dates', async () => {
    const { user, dialog } = await openEditPopup();
    const subLastDay = within(dialog).getByLabelText('Sub-task 1 Last day (optional)');
    fireEvent.change(subLastDay, { target: { value: '2026-12-09' } });
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Sub-task 1');
    fireEvent.change(subLastDay, { target: { value: '2026-12-01' } });
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });
});
