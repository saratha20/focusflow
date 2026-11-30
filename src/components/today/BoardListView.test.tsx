// The "Cards | List" switch on the Today board (owner's Board layout update),
// tested through the real app with "today" fixed to Sunday 29 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { CARD_PALETTE } from '../../logic/colors';
import { getSettings, saveTasks } from '../../storage';
import type { SubTask, Task } from '../../types';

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
  vi.setSystemTime(new Date(2026, 10, 29, 9, 0));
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

const viewButton = (name: 'Cards' | 'List') =>
  within(screen.getByRole('group', { name: 'Board view' })).getByRole('button', { name });
const officialColumn = () => screen.getByRole('region', { name: 'Official tasks' });
const rowOf = (title: string) =>
  screen.getByRole('button', { name: `Select ${title}` }).closest('li')!;

describe('Cards | List view', () => {
  it('starts on Cards; List is remembered (saved in settings) after a refresh', async () => {
    const { user, view } = await openApp([task('Report')]);
    expect(viewButton('Cards')).toHaveAttribute('aria-pressed', 'true');
    expect(within(officialColumn()).queryByRole('list')).not.toBeInTheDocument();

    await user.click(viewButton('List'));
    expect(viewButton('List')).toHaveAttribute('aria-pressed', 'true');
    expect(within(officialColumn()).getAllByRole('listitem')).toHaveLength(1);
    expect((await getSettings()).boardView).toBe('list');

    view.unmount();
    renderApp();
    await screen.findByRole('button', { name: 'Today, 29 Nov' });
    expect(viewButton('List')).toHaveAttribute('aria-pressed', 'true');
    expect(within(officialColumn()).getAllByRole('listitem')).toHaveLength(1);
  });

  it('a row shows: priority · title · due/overdue · sub-tasks "2/4" · rolled over, no category', async () => {
    const { user } = await openApp([
      task('Prepare report', {
        priority: 'high',
        plannedDate: '2026-11-29',
        deadline: '2026-11-28', // yesterday → overdue
        rolloverCount: 1,
        subTasks: [sub('a', true), sub('b', true), sub('c'), sub('d')],
      }),
      task('Quick email', { order: 1 }),
    ]);
    await user.click(viewButton('List'));
    const row = rowOf('Prepare report');
    expect(row.textContent).toMatch(
      /HIGH.*Prepare report.*Due 28 Nov.*Overdue.*2\/4.*From yesterday/,
    );
    expect(within(row).getByLabelText('2 of 4 sub-tasks done')).toBeInTheDocument();
    expect(row).not.toHaveTextContent(/Official|Personal/);
    expect(row.className).toMatch(/overdue/); // keeps the red overdue style

    // A plain task shows just its badge and title (no "0/0", no empty labels).
    expect(rowOf('Quick email').textContent).not.toMatch(/\d\/\d|Due|From/);
  });

  it('rows are picked by clicking them; ✏️ opens Task details', async () => {
    const { user } = await openApp([task('Report'), task('Email', { order: 1 })]);
    await user.click(viewButton('List'));
    await user.click(screen.getByRole('button', { name: 'Select Email' }));
    expect(rowOf('Email')).toHaveTextContent('Selected');
    const bar = screen.getByRole('region', { name: 'Current task timer' });
    expect(within(bar).getByText('Email')).toBeInTheDocument();

    await user.click(within(rowOf('Report')).getByRole('button', { name: 'Edit Report' }));
    expect(screen.getByRole('dialog', { name: 'Task details' })).toBeInTheDocument();
  });

  it('each row keeps its ⠿ handle for keyboard drag-and-drop', async () => {
    const { user } = await openApp([task('Report')]);
    await user.click(viewButton('List'));
    expect(within(rowOf('Report')).getByRole('button', { name: 'Move Report' })).toHaveAttribute(
      'aria-roledescription',
      'sortable',
    );
  });
});
