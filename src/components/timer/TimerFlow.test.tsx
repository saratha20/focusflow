// The focus timer, tested through the real app with the clock fixed to Sunday 29 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { CARD_PALETTE } from '../../logic/colors';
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
  await screen.findByText('Sunday, 29 November');
  return { user, view };
}

const timerBar = () => screen.getByRole('region', { name: 'Current task timer' });

describe('focus timer', () => {
  it('start → pause → refresh → resume → stop → Yes celebrates with the right time', async () => {
    // A second task stays on the board, so this is the normal celebration (not "all done").
    const { user, view } = await openApp([task('Prepare report'), task('Email', { order: 1 })]);

    await user.click(screen.getByRole('button', { name: 'Start timer on Prepare report' }));
    expect(within(timerBar()).getByText('Working on · Official')).toBeInTheDocument();
    expect(screen.getByText('Running')).toBeInTheDocument(); // tag on the card

    vi.setSystemTime(at(9, 10)); // worked 10 minutes
    await user.click(within(timerBar()).getByRole('button', { name: 'Pause' }));

    // A 30-minute break, then the page is refreshed.
    vi.setSystemTime(at(9, 40));
    view.unmount();
    renderApp();
    await screen.findByText('Sunday, 29 November');
    expect(within(timerBar()).getByText('Paused · Official')).toBeInTheDocument();
    expect(within(timerBar()).getByRole('timer')).toHaveTextContent('00:10:00');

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
    expect(screen.queryByRole('region', { name: 'Current task timer' })).not.toBeInTheDocument();

    await user.click(within(party).getByRole('button', { name: 'Keep going' }));
    expect(screen.queryByText('Prepare report')).not.toBeInTheDocument();
  });

  it('"Not yet" saves the time and keeps the task on today\'s list', async () => {
    const { user } = await openApp([task('Prepare report')]);
    await user.click(screen.getByRole('button', { name: 'Start timer on Prepare report' }));
    vi.setSystemTime(at(9, 20));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: 'Not yet' }));

    expect(await getSessions()).toHaveLength(1);
    expect((await getTasks())[0]).toMatchObject({ status: 'active' });
    expect(screen.getByRole('button', { name: 'Start timer on Prepare report' })).toBeVisible();
  });

  it('Undo on the celebration puts the task back on today', async () => {
    const { user } = await openApp([task('Prepare report')]);
    await user.click(screen.getByRole('button', { name: 'Start timer on Prepare report' }));
    vi.setSystemTime(at(9, 5));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: "Yes, it's done!" }));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));

    expect((await getTasks())[0]).toMatchObject({ status: 'active', completedAt: null });
    expect(screen.getByText('Restored to Today')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start timer on Prepare report' })).toBeVisible();
  });

  it('only one timer at a time: starting another task asks first', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await user.click(screen.getByRole('button', { name: 'Start timer on Report' }));
    vi.setSystemTime(at(9, 12));
    await user.click(screen.getByRole('button', { name: 'Start timer on Email' }));

    const ask = screen.getByRole('dialog', { name: 'Switch tasks?' });
    await user.click(within(ask).getByRole('button', { name: 'Stop and start this one' }));

    expect(await getActiveTimer()).toMatchObject({ taskId: 'Email', status: 'running' });
    expect(await getSessions()).toMatchObject([{ taskId: 'Report', taskTitle: 'Report' }]);
  });

  it('"Keep current" leaves the running timer alone', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await user.click(screen.getByRole('button', { name: 'Start timer on Report' }));
    await user.click(screen.getByRole('button', { name: 'Start timer on Email' }));
    await user.click(screen.getByRole('button', { name: 'Keep current' }));
    expect(await getActiveTimer()).toMatchObject({ taskId: 'Report' });
  });

  it('the timer bar stays visible on other tabs', async () => {
    const { user } = await openApp([task('Report')]);
    await user.click(screen.getByRole('button', { name: 'Start timer on Report' }));
    await user.click(screen.getAllByRole('button', { name: /Habits/ })[0]!);
    expect(within(timerBar()).getByText('Report')).toBeInTheDocument();
  });
});

describe('timer on a sub-task', () => {
  it('shows "Task › Sub-task"; Yes ticks the sub-task, then asks about the whole task', async () => {
    const { user } = await openApp([
      task('Report', { subTasks: [sub('Collect data'), { ...sub('Charts', true), order: 1 }] }),
      task('Email', { order: 1 }), // keeps the day from being "all done"
    ]);
    await user.click(screen.getByRole('button', { name: 'Report' })); // open Task details
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 1' }));
    // Starting closes Task details, so the timer bar can be seen.
    expect(screen.queryByRole('dialog', { name: 'Task details' })).not.toBeInTheDocument();
    expect(timerBar()).toHaveTextContent('Report ›, sub-task: Collect data');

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

  it('ticking the last sub-task in Task details asks to complete the task', async () => {
    const { user } = await openApp([
      task('Report', { subTasks: [sub('Only step')] }),
      task('Email', { order: 1 }), // keeps the day from being "all done"
    ]);
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.click(screen.getByRole('checkbox', { name: 'Sub-task 1 done' }));
    const ask = await screen.findByRole('dialog', { name: 'All sub-tasks done' });
    await user.click(within(ask).getByRole('button', { name: 'Yes, complete it' }));

    const party = await screen.findByRole('dialog', { name: 'Task complete!' });
    expect(party).toHaveTextContent("You completed 'Report'!"); // never timed: no time shown
    expect((await getTasks())[0]).toMatchObject({ status: 'completed' });
  });
});

describe('starting a sub-task timer from Task details', () => {
  const twoSubs = () => [
    task('Report', { subTasks: [sub('Collect data'), { ...sub('Charts'), order: 1 }] }),
  ];
  const details = () => screen.getByRole('dialog', { name: 'Task details' });

  it('shows a green "Running" label on the running sub-task when reopened', async () => {
    const { user } = await openApp(twoSubs());
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 1' }));

    await user.click(screen.getByRole('button', { name: 'Report' })); // reopen
    const rows = within(details()).getAllByRole('group', { name: /^Sub-task/ });
    expect(within(rows[0]!).getByText('Running')).toBeInTheDocument();
    expect(within(rows[0]!).queryByRole('button', { name: /Start timer/ })).not.toBeInTheDocument();
    expect(
      within(rows[1]!).getByRole('button', { name: 'Start timer on sub-task 2' }),
    ).toBeVisible();
  });

  it("another sub-task's ▶ switches the timer like a card does, keeping the time spent", async () => {
    const { user } = await openApp(twoSubs());
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 1' }));
    vi.setSystemTime(at(9, 20));

    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 2' }));
    const ask = screen.getByRole('dialog', { name: 'Switch tasks?' });
    expect(screen.queryByRole('dialog', { name: 'Task details' })).not.toBeInTheDocument();
    await user.click(within(ask).getByRole('button', { name: 'Stop and start this one' }));

    expect(await getActiveTimer()).toMatchObject({ taskId: 'Report', subTaskId: 'Charts' });
    const [saved] = await getSessions();
    expect(saved).toMatchObject({ subTaskId: 'Collect data', end: at(9, 20).getTime() });
    expect(timerBar()).toHaveTextContent('Report ›, sub-task: Charts');
  });

  it('with unsaved changes asks first: Cancel keeps the window and the changes', async () => {
    const { user } = await openApp(twoSubs());
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.type(screen.getByLabelText('Notes (optional)'), 'Ask Sam');
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 1' }));

    const ask = screen.getByRole('dialog', { name: 'Save changes before starting the timer?' });
    await user.click(within(ask).getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('Notes (optional)')).toHaveValue('Ask Sam');
    expect(await getActiveTimer()).toBeNull();
  });

  it('Save: saves the changes, closes the window and starts the timer', async () => {
    const { user } = await openApp(twoSubs());
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.type(screen.getByLabelText('Notes (optional)'), 'Ask Sam');
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 1' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.queryByRole('dialog', { name: 'Task details' })).not.toBeInTheDocument();
    expect((await getTasks())[0]).toMatchObject({ notes: 'Ask Sam' });
    expect(await getActiveTimer()).toMatchObject({ subTaskId: 'Collect data' });
  });

  it('Discard: drops the changes, closes the window and starts the timer', async () => {
    const { user } = await openApp(twoSubs());
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.type(screen.getByLabelText('Notes (optional)'), 'Ask Sam');
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 1' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));

    expect(screen.queryByRole('dialog', { name: 'Task details' })).not.toBeInTheDocument();
    expect((await getTasks())[0]).toMatchObject({ notes: '' });
    expect(await getActiveTimer()).toMatchObject({ subTaskId: 'Collect data' });
  });

  it('Save with a problem (e.g. empty name) goes back to the window and shows it', async () => {
    const { user } = await openApp(twoSubs());
    await user.click(screen.getByRole('button', { name: 'Report' }));
    await user.clear(screen.getByLabelText('Name'));
    await user.click(screen.getByRole('button', { name: 'Start timer on sub-task 1' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(within(details()).getByRole('alert')).toHaveTextContent('The task needs a name.');
    expect(await getActiveTimer()).toBeNull();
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
    await user.click(screen.getByRole('button', { name: 'Start timer on Prepare report' }));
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

    await user.click(within(screenDialog).getByRole('button', { name: 'See you tomorrow' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is not shown while another task (in the other list) is still left', async () => {
    const { user } = await openApp([
      task('Prepare report'),
      task('Call mum', { category: 'personal', order: 1 }),
    ]);
    await user.click(screen.getByRole('button', { name: 'Start timer on Prepare report' }));
    vi.setSystemTime(at(9, 5));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: "Yes, it's done!" }));

    expect(await screen.findByRole('dialog', { name: 'Task complete!' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'All done for today!' })).not.toBeInTheDocument();
  });

  it('Undo on the all-done screen puts the task back on today', async () => {
    const { user } = await openApp([task('Prepare report')]);
    await user.click(screen.getByRole('button', { name: 'Start timer on Prepare report' }));
    vi.setSystemTime(at(9, 5));
    await user.click(within(timerBar()).getByRole('button', { name: 'Stop' }));
    await user.click(screen.getByRole('button', { name: "Yes, it's done!" }));
    const screenDialog = await screen.findByRole('dialog', { name: 'All done for today!' });
    await user.click(within(screenDialog).getByRole('button', { name: 'Undo' }));

    expect((await getTasks())[0]).toMatchObject({ status: 'active', completedAt: null });
    expect(screen.getByRole('button', { name: 'Start timer on Prepare report' })).toBeVisible();
  });
});
