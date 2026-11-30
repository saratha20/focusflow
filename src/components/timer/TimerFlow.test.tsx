// The focus timer, tested through the real app with the clock fixed to Sunday 29 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { CARD_PALETTE } from '../../logic/colors';
import { quoteForDate } from '../../logic/quotes';
import { getActiveTimer, getSessions, getTasks, saveTasks } from '../../storage';
import type { SubTask, Task } from '../../types';

const at = (hour: number, minute = 0) => new Date(2026, 10, 29, hour, minute);

const sub = (id: string, done = false): SubTask => ({
  id,
  title: id,
  plannedDate: null,
  deadline: null,
  done,
  completedAt: null,
  order: 0,
});

const task = (title: string, overrides: Partial<Task> = {}): Task => ({
  id: title,
  title,
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-29',
  deadline: null,
  color: CARD_PALETTE[3]!,
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
  ...overrides,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at(9));
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
});

afterEach(() => {
  vi.useRealTimers();
});

function renderApp() {
  return render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
}

async function openApp(tasks: Task[]) {
  await saveTasks(tasks);
  const user = userEvent.setup();
  const view = renderApp();
  await screen.findByRole('button', { name: 'Today, 29 Nov' });
  return { user, view };
}

const timerBar = () => screen.getByRole('region', { name: 'Current task timer' });
type User = ReturnType<typeof userEvent.setup>;

/** Click a task card to pick it (the card itself is the "Select …" button). */
const pick = (user: User, title: string) =>
  user.click(screen.getByRole('button', { name: `Select ${title}` }));

/** The slim bar shows the status ("Working on") and an Official/Personal pill as separate bits. */
function expectStatus(status: string, category: string) {
  expect(within(timerBar()).getByText(status)).toBeInTheDocument();
  expect(within(timerBar()).getByText(category)).toBeInTheDocument();
}

/** Pick a task, then press the one Start button on the timer bar. */
async function pickAndStart(user: User, title: string) {
  await pick(user, title);
  await user.click(within(timerBar()).getByRole('button', { name: 'Start' }));
}

describe('one Start button on the timer bar', () => {
  it('shows "Pick a task" and a disabled Start when nothing is picked', async () => {
    await openApp([task('Report')]);
    expect(timerBar()).toHaveTextContent('Pick a task');
    expect(within(timerBar()).getByRole('button', { name: 'Start' })).toBeDisabled();
    // Compact box: line 2 waits at 00:00:00.
    expect(within(timerBar()).getByRole('timer')).toHaveTextContent('00:00:00');
    // No Start / Resume buttons on the cards any more.
    expect(screen.queryByRole('button', { name: /Start timer/ })).not.toBeInTheDocument();
  });

  it('clicking a card selects it (highlight + "Selected" tag) and puts its name on the bar', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await pick(user, 'Report');
    const report = screen.getByRole('button', { name: 'Select Report' });
    expect(report).toHaveAttribute('aria-pressed', 'true');
    expect(report.closest('article')).toHaveTextContent('Selected');
    expectStatus('Selected', 'Official');
    expect(within(timerBar()).getByText('Report')).toBeInTheDocument();
    expect(within(timerBar()).getByRole('button', { name: 'Start' })).toBeEnabled();

    // With no timer, picking another card just moves the selection (no question).
    await pick(user, 'Email');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(report).toHaveAttribute('aria-pressed', 'false');
    expect(within(timerBar()).getByText('Email')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Task details' })).not.toBeInTheDocument();
  });

  it('cards can be selected with the keyboard (Tab, then Enter or Space)', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    const report = screen.getByRole('button', { name: 'Select Report' });
    report.focus();
    await user.keyboard('{Enter}');
    expect(report).toHaveAttribute('aria-pressed', 'true');

    await user.tab(); // ✏️ Edit Email
    await user.tab(); // ⠿ Move Email
    await user.tab(); // Select Email
    expect(screen.getByRole('button', { name: 'Select Email' })).toHaveFocus();
    await user.keyboard(' ');
    expect(within(timerBar()).getByText('Email')).toBeInTheDocument();
  });

  it('✏️ opens Task details; clicking the card does not', async () => {
    const { user } = await openApp([task('Report')]);
    await pick(user, 'Report');
    expect(screen.queryByRole('dialog', { name: 'Task details' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit Report' }));
    expect(screen.getByRole('dialog', { name: 'Task details' })).toBeInTheDocument();
  });

  it('the selection is cleared when the task is deleted or moved off today', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await pick(user, 'Report');
    await user.click(screen.getByRole('button', { name: 'Edit Report' }));
    await user.click(screen.getByRole('button', { name: 'Delete task' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(timerBar()).toHaveTextContent('Pick a task');

    await pick(user, 'Email');
    await user.click(screen.getByRole('button', { name: 'Edit Email' }));
    fireEvent.change(screen.getByLabelText(/^Planned day/), { target: { value: '2026-12-02' } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(timerBar()).toHaveTextContent('Pick a task');
  });
});

describe('focus timer', () => {
  it('start → pause → refresh → resume → stop → Yes celebrates with the right time', async () => {
    // A second task stays on the board, so this is the normal celebration (not "all done").
    const { user, view } = await openApp([task('Prepare report'), task('Email', { order: 1 })]);

    await pickAndStart(user, 'Prepare report');
    expectStatus('Working on', 'Official');
    expect(within(timerBar()).getByRole('timer')).toHaveTextContent('00:00:00');
    expect(screen.getByText('Running')).toBeInTheDocument(); // tag on the card

    vi.setSystemTime(at(9, 10)); // worked 10 minutes
    await user.click(within(timerBar()).getByRole('button', { name: 'Pause' }));

    // A 30-minute break, then the page is refreshed.
    vi.setSystemTime(at(9, 40));
    view.unmount();
    renderApp();
    await screen.findByRole('button', { name: 'Today, 29 Nov' });
    expectStatus('Paused', 'Official');
    expect(within(timerBar()).getByRole('timer')).toHaveTextContent('00:10:00');
    // The paused task is still the highlighted one after the refresh.
    expect(screen.getByRole('button', { name: 'Select Prepare report' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(timerBar()).getByRole('button', { name: 'Resume' }));
    vi.setSystemTime(at(9, 45)); // 5 more minutes
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));

    const question = await screen.findByRole('dialog', { name: 'Did you complete this task?' });
    expect(question).toHaveTextContent('You focused for 15 min this time'); // break not counted
    await user.click(within(question).getByRole('button', { name: "Yes, it's done!" }));

    const party = await screen.findByRole('dialog', { name: 'Task complete!' });
    expect(party).toHaveTextContent("You completed 'Prepare report' in 15 min!");
    expect(party).toHaveTextContent('Great job, Priya!');

    // Saved: two sessions (10 + 5 min), no timer, task completed and gone from the board.
    const sessions = await getSessions();
    expect(sessions.map((s) => (s.end - s.start) / 60_000)).toEqual([10, 5]);
    expect(await getActiveTimer()).toBeNull();
    expect((await getTasks())[0]).toMatchObject({ status: 'completed' });
    expect(timerBar()).toHaveTextContent('Pick a task'); // completed = selection cleared

    await user.click(within(party).getByRole('button', { name: 'Keep going' }));
    expect(screen.queryByText('Prepare report')).not.toBeInTheDocument();
  });

  it('"Not yet" saves the time and keeps the task on today\'s list, still selected', async () => {
    const { user } = await openApp([task('Prepare report')]);
    await pickAndStart(user, 'Prepare report');
    vi.setSystemTime(at(9, 20));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: 'Not yet' }));

    expect(await getSessions()).toHaveLength(1);
    expect((await getTasks())[0]).toMatchObject({ status: 'active' });
    expectStatus('Selected', 'Official');
    expect(within(timerBar()).getByRole('button', { name: 'Start' })).toBeEnabled();
  });

  it('Undo on the celebration puts the task back on today', async () => {
    const { user } = await openApp([task('Prepare report')]);
    await pickAndStart(user, 'Prepare report');
    vi.setSystemTime(at(9, 5));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: "Yes, it's done!" }));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    expect((await getTasks())[0]).toMatchObject({ status: 'active', completedAt: null });
    expect(screen.getByText('Restored to Today')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select Prepare report' })).toBeVisible();
  });

  it('clicking another task while timing asks; Switch stops like Stop, then selects it', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await pickAndStart(user, 'Report');
    vi.setSystemTime(at(9, 12));
    await pick(user, 'Email');

    const ask = screen.getByRole('dialog', { name: 'Switch to Email?' });
    expect(ask).toHaveTextContent('The current timer will stop.');
    await user.click(within(ask).getByRole('button', { name: 'Switch' }));

    // Same as pressing Stop: the time is saved and "Did you complete…?" is asked.
    expect(await getSessions()).toMatchObject([{ taskId: 'Report', taskTitle: 'Report' }]);
    expect(await getActiveTimer()).toBeNull();
    const question = screen.getByRole('dialog', { name: 'Did you complete this task?' });
    expect(question).toHaveTextContent('Report');
    await user.click(within(question).getByRole('button', { name: 'Not yet' }));

    // Email is now the selected task, ready for Start.
    expect(within(timerBar()).getByText('Email')).toBeInTheDocument();
    await user.click(within(timerBar()).getByRole('button', { name: 'Start' }));
    expect(await getActiveTimer()).toMatchObject({ taskId: 'Email', status: 'running' });
  });

  it('also asks when the current timer is paused', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await pickAndStart(user, 'Report');
    await user.click(within(timerBar()).getByRole('button', { name: 'Pause' }));
    await pick(user, 'Email');
    expect(screen.getByRole('dialog', { name: 'Switch to Email?' })).toBeInTheDocument();
  });

  it('Cancel leaves the running timer alone', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await pickAndStart(user, 'Report');
    await pick(user, 'Email');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await getActiveTimer()).toMatchObject({ taskId: 'Report', status: 'running' });
    expect(within(timerBar()).getByText('Report')).toBeInTheDocument();
  });

  it('clicking the task that is being timed does nothing', async () => {
    const { user } = await openApp([task('Report')]);
    await pickAndStart(user, 'Report');
    await pick(user, 'Report');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await getActiveTimer()).toMatchObject({ taskId: 'Report', status: 'running' });
  });

  it('the timer bar shows on other tabs only while a timer exists', async () => {
    const { user } = await openApp([task('Report')]);
    await user.click(screen.getAllByRole('button', { name: /Habits/ })[0]!);
    expect(screen.queryByRole('region', { name: 'Current task timer' })).not.toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /Today/ })[0]!);
    await pickAndStart(user, 'Report');
    await user.click(screen.getAllByRole('button', { name: /Habits/ })[0]!);
    expect(within(timerBar()).getByText('Report')).toBeInTheDocument();
  });
});

describe('timer on a sub-task', () => {
  it('pick a sub-task on the bar: shows "Task › Sub-task"; Yes ticks it, then asks about the task', async () => {
    const { user } = await openApp([
      task('Report', { subTasks: [sub('Collect data'), { ...sub('Charts', true), order: 1 }] }),
      task('Email', { order: 1 }), // keeps the day from being "all done"
    ]);
    await pick(user, 'Report');
    const choices = within(timerBar()).getByRole('combobox', { name: 'What to time' });
    // Only unfinished sub-tasks can be picked; "Whole task" is chosen at first.
    expect(
      within(choices)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Whole task', 'Collect data']);
    expect(choices).toHaveDisplayValue('Whole task');
    await user.selectOptions(choices, 'Collect data');
    expect(timerBar()).toHaveTextContent('Report ›, sub-task: Collect data');
    await user.click(within(timerBar()).getByRole('button', { name: 'Start' }));
    // While timing, the choices are hidden (Stop first to time something else).
    expect(within(timerBar()).queryByRole('combobox', { name: 'What to time' })).toBeNull();

    vi.setSystemTime(at(9, 25));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    expect(await getSessions()).toMatchObject([
      { subTaskId: 'Collect data', subTaskTitle: 'Collect data' },
    ]);
    const question = screen.getByRole('dialog', { name: 'Did you complete this sub-task?' });
    await user.click(within(question).getByRole('button', { name: "Yes, it's done!" }));

    expect(screen.getByText("✓ 'Collect data' done in 25 min!")).toHaveAttribute('role', 'status');
    const ask = await screen.findByRole('dialog', { name: 'All sub-tasks done' });
    await user.click(within(ask).getByRole('button', { name: 'Yes, complete it' }));
    expect(await screen.findByRole('dialog', { name: 'Task complete!' })).toHaveTextContent(
      "You completed 'Report' in 25 min!",
    );
  });

  it('"Not yet" on a sub-task keeps that sub-task picked; ticking it falls back to the whole task', async () => {
    const { user } = await openApp([
      task('Report', { subTasks: [sub('Collect data'), { ...sub('Charts'), order: 1 }] }),
    ]);
    await pick(user, 'Report');
    await user.selectOptions(
      within(timerBar()).getByRole('combobox', { name: 'What to time' }),
      'Charts',
    );
    await user.click(within(timerBar()).getByRole('button', { name: 'Start' }));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: 'Not yet' }));
    expect(timerBar()).toHaveTextContent('Report ›, sub-task: Charts');

    await user.click(screen.getByRole('button', { name: 'Edit Report' }));
    await user.click(screen.getByRole('checkbox', { name: 'Sub-task 2 done' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(within(timerBar()).getByText('Report')).toBeInTheDocument();
    expect(timerBar()).not.toHaveTextContent('Charts');
  });

  it('ticking the last sub-task in Task details asks to complete the task', async () => {
    const { user } = await openApp([
      task('Report', { subTasks: [sub('Only step')] }),
      task('Email', { order: 1 }), // keeps the day from being "all done"
    ]);
    await user.click(screen.getByRole('button', { name: 'Edit Report' }));
    await user.click(screen.getByRole('checkbox', { name: 'Sub-task 1 done' }));
    const ask = await screen.findByRole('dialog', { name: 'All sub-tasks done' });
    await user.click(within(ask).getByRole('button', { name: 'Yes, complete it' }));

    const party = await screen.findByRole('dialog', { name: 'Task complete!' });
    expect(party).toHaveTextContent("You completed 'Report'!"); // never timed: no time shown
    expect((await getTasks())[0]).toMatchObject({ status: 'completed' });
  });

  it('Task details shows "Running" on the timed sub-task and has no ▶ buttons', async () => {
    const { user } = await openApp([
      task('Report', { subTasks: [sub('Collect data'), { ...sub('Charts'), order: 1 }] }),
    ]);
    await pick(user, 'Report');
    await user.selectOptions(
      within(timerBar()).getByRole('combobox', { name: 'What to time' }),
      'Collect data',
    );
    await user.click(within(timerBar()).getByRole('button', { name: 'Start' }));

    await user.click(screen.getByRole('button', { name: 'Edit Report' }));
    const details = screen.getByRole('dialog', { name: 'Task details' });
    const rows = within(details).getAllByRole('group', { name: /^Sub-task/ });
    expect(within(rows[0]!).getByText('Running')).toBeInTheDocument();
    expect(within(details).queryByRole('button', { name: /Start timer/ })).not.toBeInTheDocument();
  });
});

describe('sound settings', () => {
  it('can be changed from ⚙ Settings and are saved', async () => {
    const { user } = await openApp([]);
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(screen.getByRole('checkbox', { name: 'Play celebration sounds' }));
    await user.click(screen.getByRole('radio', { name: /Soft chimes/ }));
    const saved = JSON.parse(localStorage.getItem('focusflow:settings')!);
    expect(saved).toMatchObject({ soundOn: false, soundTheme: 'soft-chimes' });
    expect(screen.getByText(/Your data is saved only in this browser/)).toBeInTheDocument();
  });
});

describe('all done for today', () => {
  it('finishing the last task of the day shows the all-done screen', async () => {
    const done = task('Gym', {
      category: 'personal',
      status: 'completed',
      completedAt: at(7).getTime(),
    });
    const { user } = await openApp([done, task('Prepare report', { order: 1 })]);
    await pickAndStart(user, 'Prepare report');
    vi.setSystemTime(at(9, 40));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: "Yes, it's done!" }));

    const screenDialog = await screen.findByRole('dialog', { name: 'All done for today!' });
    expect(screen.queryByRole('dialog', { name: 'Task complete!' })).not.toBeInTheDocument();
    expect(screenDialog).toHaveTextContent('Amazing work, Priya!');
    expect(screenDialog).toHaveTextContent("Last one: 'Prepare report' in 40 min");
    const stats = within(screenDialog).getByRole('list', { name: 'Today in numbers' });
    expect(stats).toHaveTextContent('2tasks done'); // Gym earlier + this one
    expect(stats).toHaveTextContent('40 minfocused today');
    // Today's quote is shown here now (not on the Today screen).
    expect(
      within(screenDialog).getByRole('figure', { name: "Today's motivation" }),
    ).toHaveTextContent(quoteForDate('2026-11-29').text);

    await user.click(within(screenDialog).getByRole('button', { name: 'See you tomorrow' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is not shown while another task (in the other list) is still left', async () => {
    const { user } = await openApp([
      task('Prepare report'),
      task('Call mum', { category: 'personal', order: 1 }),
    ]);
    await pickAndStart(user, 'Prepare report');
    vi.setSystemTime(at(9, 5));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: "Yes, it's done!" }));

    expect(await screen.findByRole('dialog', { name: 'Task complete!' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'All done for today!' })).not.toBeInTheDocument();
  });

  it('Undo on the all-done screen puts the task back on today', async () => {
    const { user } = await openApp([task('Prepare report')]);
    await pickAndStart(user, 'Prepare report');
    vi.setSystemTime(at(9, 5));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: "Yes, it's done!" }));
    const screenDialog = await screen.findByRole('dialog', { name: 'All done for today!' });
    await user.click(within(screenDialog).getByRole('button', { name: 'Undo' }));

    expect((await getTasks())[0]).toMatchObject({ status: 'active', completedAt: null });
    expect(screen.getByRole('button', { name: 'Select Prepare report' })).toBeVisible();
  });
});
