// Clicks through the real app like a user would, with "today" fixed to Sunday 29 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { getClassifierMemory, getTasks } from '../../storage';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); // only freeze the date; timers run normally
  vi.setSystemTime(new Date(2026, 10, 29, 9, 0));
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
});

afterEach(() => {
  vi.useRealTimers();
});

async function openApp() {
  const user = userEvent.setup();
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
  await screen.findByText("Hi Priya, let's make today count.");
  return user;
}

async function startAdding(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Add task' }));
  await user.type(screen.getByLabelText('What do you need to do?'), name);
  await user.click(screen.getByRole('button', { name: 'Next' }));
}

describe('Add task wizard', () => {
  it('auto-detects an Official task and saves it', async () => {
    const user = await openApp();
    await startAdding(user, 'Prepare Q4 client report');

    // When? (defaults to today) → Next
    expect(screen.getByText('When do you want to do this?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));

    // Last day → pick 30 Nov
    fireEvent.change(screen.getByLabelText('What is the last day to complete it?'), {
      target: { value: '2026-11-30' },
    });
    await user.click(screen.getByRole('button', { name: 'Next' }));

    // Category was NOT asked; it shows as detected
    expect(screen.getByText('Detected automatically')).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByText('Official')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'No, save task' }));

    expect(
      await screen.findByText('Added “Prepare Q4 client report” to your pool'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Task Pool, 1 task' })).toBeInTheDocument();

    const [task] = await getTasks();
    expect(task).toMatchObject({
      title: 'Prepare Q4 client report',
      category: 'official',
      plannedDate: '2026-11-29',
      originalPlannedDate: '2026-11-29',
      deadline: '2026-11-30',
    });
  });

  it('asks Personal or Official when unsure, and learns from the answer', async () => {
    const user = await openApp();
    await startAdding(user, 'Book dentist appointment');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'No deadline' }));

    expect(screen.getByText('Is this Personal or Official?')).toBeInTheDocument();
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Personal/ }));
    await user.click(screen.getByRole('button', { name: 'No, save task' }));
    await screen.findByText(/Added/);
    expect((await getClassifierMemory()).dentist).toEqual({ personal: 1, official: 0 });

    // A similar task is now detected without asking
    await user.click(screen.getByRole('button', { name: 'Add another task' }));
    await user.type(screen.getByLabelText('What do you need to do?'), 'Dentist check-up');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'No deadline' }));
    expect(screen.getByText('Detected automatically')).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByText('Personal')).toBeInTheDocument();
  });

  it('learns when the user switches a detected category', async () => {
    const user = await openApp();
    await startAdding(user, 'Shopping for office party');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'No deadline' }));
    // "shopping" (Personal) and "office" (Official) both match → it asks
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Official/ }));
    await user.click(screen.getByRole('button', { name: 'Switch to Personal' }));
    expect(screen.getByText('Your choice')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'No, save task' }));
    await screen.findByText(/Added/);
    expect((await getTasks())[0]!.category).toBe('personal');
    expect((await getClassifierMemory()).party).toEqual({ personal: 1, official: 0 });
  });

  it('blocks a last day before the planned day', async () => {
    const user = await openApp();
    await startAdding(user, 'Client meeting');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(screen.getByLabelText('What is the last day to complete it?'), {
      target: { value: '2026-11-28' },
    });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('alert')).toHaveTextContent("can't be before the planned day");
  });

  it('adds sub-tasks one by one and checks their dates', async () => {
    const user = await openApp();
    await startAdding(user, 'Prepare client report');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(screen.getByLabelText('What is the last day to complete it?'), {
      target: { value: '2026-12-02' },
    });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Yes, add sub-tasks' }));

    await user.type(screen.getByLabelText('Sub-task name'), 'Collect sales data');
    await user.click(screen.getByRole('button', { name: 'Add another' }));
    expect(
      within(screen.getByRole('list', { name: 'Sub-tasks added so far' })).getByText(
        'Collect sales data',
      ),
    ).toBeInTheDocument();

    // A sub-task can't end after the main task's last day (2 Dec)
    await user.type(screen.getByLabelText('Sub-task name'), 'Write summary');
    fireEvent.change(screen.getByLabelText(/Last day/), { target: { value: '2026-12-05' } });
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('alert')).toHaveTextContent("can't be after the main task's last day");

    fireEvent.change(screen.getByLabelText(/Last day/), { target: { value: '2026-12-01' } });
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(await screen.findByText('2 sub-tasks')).toBeInTheDocument();

    const [task] = await getTasks();
    expect(task!.subTasks.map((s) => [s.title, s.deadline])).toEqual([
      ['Collect sales data', null],
      ['Write summary', '2026-12-01'],
    ]);
  });
});

describe('"Add task" naming (owner\'s Board layout update)', () => {
  it('header button, its N tooltip, the popup title and the phone "+" all say "Add task"', async () => {
    const user = await openApp();
    const header = within(screen.getByRole('banner')).getByRole('button', { name: 'Add task' });
    expect(header).toHaveTextContent('Add task');
    expect(header).toHaveAttribute('title', 'Add task (shortcut: N)');
    expect(header).toHaveAttribute('aria-keyshortcuts', 'N');
    // The floating "+" (phones) has the same name; the header has the other one.
    expect(screen.getAllByRole('button', { name: 'Add task' })).toHaveLength(2);
    expect(screen.queryByText(/Add to pool/)).not.toBeInTheDocument();

    await user.keyboard('n');
    expect(screen.getByRole('dialog', { name: 'Add task' })).toBeInTheDocument();
  });
});

describe('N shortcut and the Task Pool', () => {
  it('opens the wizard with N, and an unscheduled task can be scheduled from the pool', async () => {
    const user = await openApp();
    await user.keyboard('n');
    const nameBox = screen.getByLabelText('What do you need to do?');
    expect(nameBox).toHaveValue(''); // the "n" was not typed into the box
    await user.type(nameBox, 'Gym: leg day');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Not sure yet' }));
    await user.click(screen.getByRole('button', { name: 'No deadline' }));
    await user.click(screen.getByRole('button', { name: 'No, save task' }));
    await user.click(await screen.findByRole('button', { name: 'Done' }));

    await user.click(screen.getByRole('button', { name: 'Task Pool, 1 task' }));
    const unscheduled = screen.getByRole('region', { name: 'Not scheduled yet' });
    expect(within(unscheduled).getByText('Gym: leg day')).toBeInTheDocument();

    await user.click(within(unscheduled).getByRole('button', { name: 'Schedule' }));
    fireEvent.change(screen.getByLabelText('Planned date for Gym: leg day'), {
      target: { value: '2026-12-01' },
    });
    await user.click(screen.getByRole('button', { name: 'Save' }));

    const upcoming = await screen.findByRole('region', { name: 'Upcoming' });
    expect(within(upcoming).getByText('Planned 1 Dec')).toBeInTheDocument();
    expect((await getTasks())[0]!.originalPlannedDate).toBe('2026-12-01');
  });

  it('does not open the wizard when N is typed into a text box', async () => {
    const user = await openApp();
    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Add task' }));
    await user.type(screen.getByLabelText('What do you need to do?'), 'Plan');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByLabelText('What do you need to do?')).toHaveValue('Plan');
  });
});

describe('focus (where the typing cursor is)', () => {
  it('puts the cursor in the name box after "Add another task"', async () => {
    const user = await openApp();
    await startAdding(user, 'Gym: leg day');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'No deadline' }));
    await user.click(screen.getByRole('button', { name: 'No, save task' }));
    await user.click(await screen.findByRole('button', { name: 'Add another task' }));

    const nameBox = screen.getByLabelText('What do you need to do?');
    expect(nameBox).toHaveFocus();
    await user.keyboard('Call mom'); // typing works straight away, without clicking the box
    expect(nameBox).toHaveValue('Call mom');
  });

  it('moves the cursor to the date box on the next step', async () => {
    const user = await openApp();
    await startAdding(user, 'Gym: leg day');
    expect(screen.getByLabelText('When do you want to do this?')).toHaveFocus();
  });
});

describe('red error message in the wizard', () => {
  it('disappears as soon as a valid last day is picked', async () => {
    const user = await openApp();
    await startAdding(user, 'Client meeting');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    const lastDay = screen.getByLabelText('What is the last day to complete it?');
    fireEvent.change(lastDay, { target: { value: '2026-11-28' } });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    fireEvent.change(lastDay, { target: { value: '2026-11-27' } });
    expect(screen.getByRole('alert')).toBeInTheDocument(); // still wrong

    await user.click(screen.getByRole('button', { name: 'Same day' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('disappears as soon as a valid sub-task date is picked', async () => {
    const user = await openApp();
    await startAdding(user, 'Client report');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(screen.getByLabelText('What is the last day to complete it?'), {
      target: { value: '2026-12-02' },
    });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'Yes, add sub-tasks' }));
    await user.type(screen.getByLabelText('Sub-task name'), 'Charts');
    const subLastDay = screen.getByLabelText(/Last day/);
    fireEvent.change(subLastDay, { target: { value: '2026-12-05' } });
    await user.click(screen.getByRole('button', { name: 'Add another' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    fireEvent.change(subLastDay, { target: { value: '2026-12-02' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('priority in the wizard', () => {
  async function toSubTaskQuestion(user: ReturnType<typeof userEvent.setup>, name: string) {
    await startAdding(user, name);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'No deadline' }));
  }

  it('is on the sub-tasks step (not a new step), with Medium pre-selected', async () => {
    const user = await openApp();
    await toSubTaskQuestion(user, 'Client meeting');
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Are there any sub-tasks?')).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Medium' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(dialog.getByRole('button', { name: 'No, save task' }));
    await screen.findByText(/Added/);
    expect((await getTasks())[0]!.priority).toBe('medium');
  });

  it('pre-selects High for "urgent", and the user can change it', async () => {
    const user = await openApp();
    await toSubTaskQuestion(user, 'URGENT: reply to client');
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'High' })).toHaveAttribute('aria-pressed', 'true');
    expect(dialog.getByText('Set to High because the name says “urgent”.')).toBeInTheDocument();

    await user.click(dialog.getByRole('button', { name: 'Low' }));
    expect(dialog.getByRole('button', { name: 'Low' })).toHaveAttribute('aria-pressed', 'true');
    expect(dialog.queryByText(/Set to High because/)).not.toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'No, save task' }));
    await screen.findByText(/Added/);
    expect((await getTasks())[0]!.priority).toBe('low');
  });
});

describe('default buttons (Enter)', () => {
  it('"No, save task" is the main button and Enter saves; on "Added", Enter is Done', async () => {
    const user = await openApp();
    await startAdding(user, 'Client meeting');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(screen.getByRole('button', { name: 'No deadline' }));

    const save = screen.getByRole('button', { name: 'No, save task' });
    expect(save).toHaveFocus();
    expect(save.className).toMatch(/primary/);
    expect(screen.getByRole('button', { name: 'Yes, add sub-tasks' }).className).not.toMatch(
      /primary/,
    );

    await user.keyboard('{Enter}');
    expect(await screen.findByText(/Added/)).toBeInTheDocument();
    expect((await getTasks())[0]!.subTasks).toEqual([]);

    const done = screen.getByRole('button', { name: 'Done' });
    expect(done).toHaveFocus();
    expect(done.className).toMatch(/primary/);
    expect(screen.getByRole('button', { name: 'Add another task' }).className).not.toMatch(
      /primary/,
    );
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
