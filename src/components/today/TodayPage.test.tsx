// The Today board, tested through the real app with "today" fixed to Sunday 29 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { CARD_PALETTE } from '../../logic/colors';
import { plantForDate } from '../../logic/dailyPlant';
import { quoteForDate } from '../../logic/quotes';
import { addSession, getSettings, getTasks, saveTasks } from '../../storage';
import type { SubTask, Task } from '../../types';

const sub = (id: string, overrides: Partial<SubTask> = {}): SubTask => ({
  id,
  title: id,
  plannedDate: null,
  deadline: null,
  done: false,
  completedAt: null,
  order: 0,
  ...overrides,
});

const task = (title: string, overrides: Partial<Task> = {}): Task => ({
  id: title,
  title,
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: '2026-11-29',
  deadline: null,
  color: CARD_PALETTE[3]!,
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
  ...overrides,
  // A task is first planned for the day it's planned for, unless the test says otherwise.
  originalPlannedDate: overrides.originalPlannedDate ?? overrides.plannedDate ?? '2026-11-29',
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 29, 9, 0));
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
});

afterEach(() => {
  vi.useRealTimers();
});

async function openApp(tasks: Task[]) {
  await saveTasks(tasks);
  const user = userEvent.setup();
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
  await screen.findByRole('button', { name: 'Today, 29 Nov' });
  return user;
}

const column = (name: 'Personal' | 'Official') =>
  screen.getByRole('region', { name: `${name} tasks` });

/** A button of the "Official | Personal" switch (its name also says how many tasks). */
const modeButton = (name: 'Personal' | 'Official') =>
  within(screen.getByRole('group', { name: 'Focus mode' })).getByRole('button', {
    name: new RegExp(`^${name} \\(`),
  });

describe('Today board', () => {
  it('shows only the chosen list (full width, no side strip); Official first in the switch', async () => {
    await openApp([task('Report'), task('Gym', { category: 'personal' })]);
    const regions = screen
      .getAllByRole('region')
      .map((r) => r.getAttribute('aria-label'))
      .filter((name) => name?.endsWith(' tasks'));
    expect(regions).toEqual(['Official tasks']);
    const toggle = within(screen.getByRole('group', { name: 'Focus mode' })).getAllByRole('button');
    // Each button has a small count badge: "Official 1" / "Personal 1".
    expect(toggle.map((b) => b.textContent)).toEqual(['Official1', 'Personal1']);
    expect(toggle.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Official (1 task)',
      'Personal (1 task)',
    ]);
  });

  it("shows today's tasks in the focused list, and hides other days", async () => {
    await openApp([
      task('Prepare Q4 client report', { deadline: '2026-11-30' }),
      task('Update project timeline', { order: 1 }),
      task('Gym: leg day', { category: 'personal' }),
      task('Next week thing', { plannedDate: '2026-12-05' }),
      task('Done already', { status: 'completed' }),
    ]);
    expect(within(column('Official')).getByText('2 tasks')).toBeInTheDocument();
    expect(within(column('Official')).getByText('Due 30 Nov')).toBeInTheDocument();
    expect(screen.queryByText('Next week thing')).not.toBeInTheDocument();
    expect(screen.queryByText('Done already')).not.toBeInTheDocument();
  });

  it('the other list is not shown at all; only its count on the switch', async () => {
    await openApp([
      task('Report'),
      task('Gym: leg day', { category: 'personal', plannedDate: '2026-11-28' }), // rolled over
      task('Call mom', { category: 'personal', deadline: '2026-11-28' }), // overdue
    ]);
    expect(screen.queryByRole('region', { name: 'Personal tasks' })).not.toBeInTheDocument();
    expect(modeButton('Personal')).toHaveAccessibleName('Personal (2 tasks)');
    // Nothing from the Personal cards is shown: no names, no badges.
    expect(screen.queryByText('Gym: leg day')).not.toBeInTheDocument();
    expect(screen.queryByText('Call mom')).not.toBeInTheDocument();
    expect(screen.queryByText('From yesterday')).not.toBeInTheDocument();
    expect(screen.queryByText('Overdue')).not.toBeInTheDocument();
  });

  it('switches mode with the Official | Personal switch, and remembers it', async () => {
    const user = await openApp([task('Report'), task('Gym', { category: 'personal' })]);
    expect(modeButton('Official')).toHaveAttribute('aria-pressed', 'true');

    await user.click(modeButton('Personal'));
    expect(column('Personal')).toBeInTheDocument();
    expect(screen.getByText('Gym')).toBeInTheDocument();
    expect(screen.queryByText('Report')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Official tasks' })).not.toBeInTheDocument();
    expect(modeButton('Personal')).toHaveAttribute('aria-pressed', 'true');
    expect((await getSettings()).focusMode).toBe('personal');

    await user.click(modeButton('Official'));
    expect(screen.getByText('Report')).toBeInTheDocument();
    expect((await getSettings()).focusMode).toBe('official');
  });

  it('shows sub-task progress on the card', async () => {
    await openApp([task('Report', { subTasks: [sub('a', { done: true }), sub('b'), sub('c')] })]);
    expect(screen.getByText('1 / 3 sub-tasks')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '1 of 3 sub-tasks done' })).toBeInTheDocument();
  });

  it('shows a card on the day one of its sub-tasks is planned', async () => {
    await openApp([
      task('Prepare client report', {
        plannedDate: '2026-12-02',
        subTasks: [sub('Collect sales data', { plannedDate: '2026-11-29' })],
      }),
    ]);
    expect(screen.getByText('📌 Today: Collect sales data')).toBeInTheDocument();
  });
});

describe('rollover', () => {
  it('moves unfinished tasks from earlier days to today, with badges', async () => {
    await openApp([
      task('Pay electricity bill', { category: 'personal', plannedDate: '2026-11-28' }),
      task('Write review notes', { plannedDate: '2026-11-27', deadline: '2026-12-02' }),
      task('Reply to invoice emails', { plannedDate: '2026-11-28', deadline: '2026-11-28' }),
    ]);
    expect(within(column('Official')).getByText('Rolled over 2×')).toBeInTheDocument();
    const invoice = screen.getByText('Reply to invoice emails').closest('article')!;
    // Overdue = red border on the card + an outline badge with a clock icon (not the solid HIGH style)
    const overdueBadge = within(invoice).getByText('Overdue');
    expect(overdueBadge.querySelector('svg[data-icon="clock"]')).not.toBeNull();
    expect(overdueBadge.className).toMatch(/overdueBadge/);
    expect(invoice.className).toMatch(/overdue/);

    // The Personal task rolled over too: switch to Personal mode to see it.
    await userEvent.click(modeButton('Personal'));
    expect(within(column('Personal')).getByText('From yesterday')).toBeInTheDocument();

    const saved = await getTasks();
    const review = saved.find((t) => t.id === 'Write review notes')!;
    expect(review).toMatchObject({
      plannedDate: '2026-11-29',
      originalPlannedDate: '2026-11-27',
      rolloverCount: 2,
    });
  });

  it('happens by itself when a new day starts while the app is open', async () => {
    vi.setSystemTime(new Date(2026, 10, 29, 23, 59));
    await openApp([task('Late-night task')]);
    expect(screen.queryByText('From yesterday')).not.toBeInTheDocument();

    vi.setSystemTime(new Date(2026, 10, 30, 7, 0));
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange')); // e.g. the laptop wakes up
    });
    expect(await screen.findByRole('button', { name: 'Today, 30 Nov' })).toBeInTheDocument();
    expect(screen.getByText('From yesterday')).toBeInTheDocument();
  });
});

describe('task details from the board', () => {
  it('opens on click; ticking a sub-task saves straight away', async () => {
    const user = await openApp([task('Report', { subTasks: [sub('a'), sub('b')] })]);
    await user.click(screen.getByRole('button', { name: 'Edit Report' }));
    const dialog = screen.getByRole('dialog', { name: 'Task details' });

    await user.click(within(dialog).getByRole('checkbox', { name: 'Sub-task 1 done' }));
    expect((await getTasks())[0]!.subTasks[0]!.done).toBe(true); // saved without "Save changes"

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(); // back on the board
    expect(screen.getByText('1 / 2 sub-tasks')).toBeInTheDocument();
  });

  it('changes the card colour and notes', async () => {
    const user = await openApp([task('Report')]);
    await user.click(screen.getByRole('button', { name: 'Edit Report' }));
    const dialog = screen.getByRole('dialog', { name: 'Task details' });
    await user.click(within(dialog).getByRole('radio', { name: 'Violet' }));
    await user.type(within(dialog).getByLabelText(/Notes/), 'Ask Sam for the figures');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    const [saved] = await getTasks();
    expect(saved!.color).toEqual(CARD_PALETTE[4]);
    expect(saved!.notes).toBe('Ask Sam for the figures');
    const card = screen.getByText('Report').closest('article')!;
    expect(card).toHaveStyle({ background: CARD_PALETTE[4]!.bg });
  });
});

describe('overdue task that rolled over (bug fix)', () => {
  it('saves notes and colour without a date error, and shows a gentle overdue note', async () => {
    vi.setSystemTime(new Date(2026, 11, 1, 9, 0)); // Tuesday 1 Dec
    const user = userEvent.setup();
    await saveTasks([task('Reply to invoice emails', { deadline: '2026-11-29' })]); // planned 29 Nov
    render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Edit Reply to invoice emails' }));
    const dialog = screen.getByRole('dialog', { name: 'Task details' });

    // Gentle note, not a red error
    expect(
      within(dialog).getByText('This task is overdue. Change the last day?'),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/Notes/), 'Chase the vendor');
    await user.click(within(dialog).getByRole('radio', { name: 'Green' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(); // saved and closed
    const [saved] = await getTasks();
    expect(saved).toMatchObject({
      notes: 'Chase the vendor',
      color: CARD_PALETTE[6],
      plannedDate: '2026-12-01',
      deadline: '2026-11-29',
    });
  });

  it('still blocks a last day before the planned day if the user changes it', async () => {
    vi.setSystemTime(new Date(2026, 11, 1, 9, 0));
    const user = userEvent.setup();
    await saveTasks([task('Reply to invoice emails', { deadline: '2026-11-29' })]);
    render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await user.click(await screen.findByRole('button', { name: 'Edit Reply to invoice emails' }));
    const dialog = screen.getByRole('dialog', { name: 'Task details' });
    const lastDay = within(dialog).getByLabelText(/^Last day/);

    fireEvent.change(lastDay, { target: { value: '2026-11-30' } }); // changed, still too early
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent("can't be before the planned day");

    fireEvent.change(lastDay, { target: { value: '2026-12-03' } }); // fixed
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/This task is overdue/)).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect((await getTasks())[0]!.deadline).toBe('2026-12-03');
  });
});

describe('priority on the board', () => {
  it('sorts High, Medium, Low and shows a badge with icon and word for each', async () => {
    await openApp([
      task('Low thing', { priority: 'low', order: 0 }),
      task('Medium thing', { priority: 'medium', order: 1 }),
      task('High thing', { priority: 'high', order: 2 }),
    ]);
    const titles = within(column('Official'))
      .getAllByRole('article')
      .map((a) => within(a).getByRole('heading').textContent);
    expect(titles).toEqual(['High thing', 'Medium thing', 'Low thing']);

    // Each badge has its own icon and word (not just a colour), and screen readers hear "… priority".
    const card = (title: string) => screen.getByText(title).closest('article')!;
    expect(within(card('High thing')).getByText('HIGH')).toHaveTextContent('▲HIGH priority');
    expect(within(card('Medium thing')).getByText('Medium')).toHaveTextContent('●Medium priority');
    expect(within(card('Low thing')).getByText('Low')).toHaveTextContent('▼Low priority');
  });

  it('can be changed in Task details, and the card moves to its group', async () => {
    const user = await openApp([
      task('First', { priority: 'medium', order: 0 }),
      task('Second', { priority: 'medium', order: 1 }),
    ]);
    await user.click(screen.getByRole('button', { name: 'Edit Second' }));
    const dialog = screen.getByRole('dialog', { name: 'Task details' });
    await user.click(within(dialog).getByRole('button', { name: 'High' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect((await getTasks()).find((t) => t.id === 'Second')!.priority).toBe('high');
    const titles = within(column('Official'))
      .getAllByRole('article')
      .map((a) => within(a).getByRole('heading').textContent);
    expect(titles).toEqual(['Second', 'First']);
  });
});

describe('daily motivation', () => {
  it('is not in the Today content (only in the header and on the "All done" screen)', async () => {
    await openAppWithView([]);
    expect(screen.queryByRole('figure', { name: "Today's motivation" })).not.toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).queryByText(quoteForDate('2026-11-29').text, { exact: false })).toBeNull();
  });
});

describe('compact Today layout', () => {
  it('puts greeting, timer box, Official | Personal and Cards | List in ONE row, in that order', async () => {
    await openAppWithView([task('Report')]);
    const greeting = screen.getByRole('heading', { level: 1 });
    const timer = screen.getByRole('region', { name: 'Current task timer' });
    const mode = screen.getByRole('group', { name: 'Focus mode' });
    const view = screen.getByRole('group', { name: 'Board view' });
    const row = greeting.parentElement!;
    for (const part of [timer, mode, view]) expect(row).toContainElement(part);
    const order = [greeting, timer, mode, view];
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1]!.compareDocumentPosition(order[i]!)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }
    // The board is not part of the row.
    expect(row).not.toContainElement(screen.getByRole('region', { name: 'Official tasks' }));
  });

  it('shows the name with each word capitalised, without changing the saved name', async () => {
    localStorage.setItem(
      'focusflow:user',
      JSON.stringify({ name: 'bannishika banerjee', onboardedAt: 1 }),
    );
    await openAppWithView([]);
    const greeting = screen.getByRole('heading', { level: 1 });
    expect(greeting).toHaveTextContent('Hi Bannishika Banerjee 👋');
    expect(greeting).toHaveAttribute('title', 'Hi Bannishika Banerjee 👋'); // full name on hover
    expect(JSON.parse(localStorage.getItem('focusflow:user')!).name).toBe('bannishika banerjee');
  });

  it('shows the date in the Today tab ("Today · 29 Nov") and only "Hi <name> 👋" as the greeting', async () => {
    await openAppWithView([]);
    const tab = screen.getByRole('button', { name: 'Today, 29 Nov' });
    expect(tab).toHaveTextContent('Today · 29 Nov');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Hi Priya 👋$/);
    // The long date line is gone from the greeting area.
    expect(screen.queryByText('Sunday, 29 November')).not.toBeInTheDocument();
  });

  it('shows the board hint to a new user', async () => {
    await openAppWithView([task('Report')]);
    expect(screen.getByText(/Click a task to pick it, then press Start/)).toBeInTheDocument();
  });

  it('hides the board hint once the timer has been used 3 times', async () => {
    for (const id of ['a', 'b', 'c']) {
      await addSession({
        id,
        taskId: 'Report',
        subTaskId: null,
        taskTitle: 'Report',
        subTaskTitle: null,
        category: 'official',
        start: new Date(2026, 10, 28, 9, 0).getTime(),
        end: new Date(2026, 10, 28, 9, 30).getTime(),
      });
    }
    await openAppWithView([task('Report')]);
    expect(screen.queryByText(/Click a task to pick it, then press Start/)).not.toBeInTheDocument();
  });
});

async function openAppWithView(tasks: Task[]) {
  await saveTasks(tasks);
  const view = render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
  await screen.findByRole('button', { name: 'Today, 29 Nov' });
  return { view };
}

describe('daily quote in the header', () => {
  it("shows today's quote in the header (full quote on hover), and a different one tomorrow", async () => {
    const { view } = await openAppWithView([]);
    const header = screen.getByRole('banner');
    const today = quoteForDate('2026-11-29');
    const line = within(header).getByText(today.text, { exact: false });
    expect(line).toHaveAttribute('title', expect.stringContaining(today.text));

    view.unmount();
    vi.setSystemTime(new Date(2026, 10, 30, 9, 0));
    render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await screen.findByRole('button', { name: 'Today, 30 Nov' });
    expect(
      within(screen.getByRole('banner')).getByText(quoteForDate('2026-11-30').text, {
        exact: false,
      }),
    ).toBeInTheDocument();
  });
});

describe('daily drawing in the corner of the board', () => {
  const picture = () =>
    within(screen.getByRole('region', { name: 'Official tasks' }))
      .getByText((_, el) => el?.tagName.toLowerCase() === 'svg' && el.hasAttribute('data-plant'))
      .getAttribute('data-plant');

  it('is the same picture all day, and a different one the next day', async () => {
    const { view } = await openAppWithView([]);
    const sunday = picture();
    expect(sunday).toBe(plantForDate('2026-11-29'));

    // Same day again (e.g. after a refresh): same picture.
    view.unmount();
    vi.setSystemTime(new Date(2026, 10, 29, 18, 0));
    const again = render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await screen.findByRole('button', { name: 'Today, 29 Nov' });
    expect(picture()).toBe(sunday);

    // Next day: a different picture.
    again.unmount();
    vi.setSystemTime(new Date(2026, 10, 30, 9, 0));
    render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await screen.findByRole('button', { name: 'Today, 30 Nov' });
    expect(picture()).toBe(plantForDate('2026-11-30'));
    expect(picture()).not.toBe(sunday);
  });
});
