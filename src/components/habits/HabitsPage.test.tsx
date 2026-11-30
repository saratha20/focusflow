// The Habits tab, tested through the real app with "today" fixed to Monday 30 Nov 2026.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { getHabitLogs, getHabits, saveHabit, setHabitDone } from '../../storage';
import type { Habit } from '../../types';

/** A habit created at 9 AM on 20 Nov 2026 (so the past 10 days can be ticked). */
const habit = (id: string, name: string, order = 0): Habit => ({
  id,
  name,
  emoji: null,
  color: 'mint',
  createdAt: new Date(2026, 10, 20, 9).getTime(),
  order,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 30, 9, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

function renderApp() {
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
}

async function openHabits(habits: Habit[] = []) {
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
  for (const h of habits) await saveHabit(h);
  const user = userEvent.setup();
  renderApp();
  await user.click(await screen.findByRole('button', { name: 'Habits' }));
  return user;
}

const todayList = () => screen.getByRole('region', { name: 'Today' });
const tickButton = (name: RegExp) => within(todayList()).getByRole('button', { name });

describe('welcome screen', () => {
  it('saves the starting habits the user picks', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.type(await screen.findByLabelText('What should we call you?'), 'Priya');
    await user.click(screen.getByRole('button', { name: '💧 Drink 2L water' }));
    await user.type(screen.getByLabelText('Your own habit'), 'Stretch{Enter}');
    await user.click(screen.getByRole('button', { name: "Let's start" }));

    await screen.findByText("Hi Priya, let's make today count.");
    expect((await getHabits()).map((h) => [h.emoji, h.name])).toEqual([
      ['💧', 'Drink 2L water'],
      [null, 'Stretch'],
    ]);
    await user.click(screen.getByRole('button', { name: 'Habits' }));
    expect(tickButton(/^Stretch: not done yet/)).toBeInTheDocument();
  });
});

describe('Habits tab', () => {
  it('shows a friendly empty state and adds a habit', async () => {
    const user = await openHabits();
    expect(screen.getByText(/No habits yet/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Add habit' }));
    const dialog = screen.getByRole('dialog', { name: 'Add a habit' });
    await user.type(within(dialog).getByLabelText('Habit name'), 'Walk the dog');
    await user.click(within(dialog).getByRole('button', { name: '🚶' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add habit' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(tickButton(/^Walk the dog: not done yet/)).toBeInTheDocument();
    // The first habit gets the first pastel colour automatically.
    expect((await getHabits())[0]).toMatchObject({
      name: 'Walk the dog',
      emoji: '🚶',
      color: 'lemon',
    });
  });

  it('ticks and unticks today, and saves it', async () => {
    const user = await openHabits([habit('w', 'Water'), habit('r', 'Read', 1)]);
    await user.click(tickButton(/^Water/));
    expect(tickButton(/^Water/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('1 of 2 done today')).toBeInTheDocument();
    expect(await getHabitLogs()).toEqual([
      expect.objectContaining({ habitId: 'w', date: '2026-11-30' }),
    ]);

    await user.click(tickButton(/^Water/));
    expect(tickButton(/^Water/)).toHaveAttribute('aria-pressed', 'false');
    expect(await getHabitLogs()).toEqual([]);
  });

  it('shows the streak and celebrates when every habit is done today', async () => {
    await setHabitDone('w', '2026-11-28', true, 1);
    await setHabitDone('w', '2026-11-29', true, 1);
    const user = await openHabits([habit('w', 'Water')]);
    expect(within(todayList()).getByText('🔥 2 days in a row')).toBeInTheDocument();

    await user.click(tickButton(/^Water/));
    expect(within(todayList()).getByText(/🔥 3 days in a row/)).toBeInTheDocument();
    expect(await screen.findByText('🎉 All habits done for today, Priya!')).toBeInTheDocument();
  });

  it('week grid: past days can be ticked, future days cannot', async () => {
    const user = await openHabits([habit('w', 'Water')]);
    const grid = screen.getByRole('table', { name: 'Habits this week' });
    // 30 Nov is a Monday, so Tuesday 1 Dec is in the future.
    expect(within(grid).getByRole('button', { name: /Water, Tuesday 1 December/ })).toBeDisabled();
    const today = within(grid).getByRole('button', { name: /Water, Monday 30 November \(today\)/ });
    expect(today).toBeEnabled();

    // Go back a week and tick last Friday.
    await user.click(screen.getByRole('button', { name: 'Previous week' }));
    const friday = within(grid).getByRole('button', { name: /Water, Friday 27 November/ });
    await user.click(friday);
    expect(friday).toHaveAttribute('aria-pressed', 'true');
    expect(await getHabitLogs()).toEqual([
      expect.objectContaining({ habitId: 'w', date: '2026-11-27' }),
    ]);
    // Other past days are missed: a red ✗, and screen readers hear "missed".
    const thursday = within(grid).getByRole('button', { name: /Water, Thursday 26 November/ });
    expect(thursday).toHaveAccessibleName(/missed/);
    expect(thursday).toHaveTextContent('✗');
    // Today stays an empty box until it's ticked.
    await user.click(screen.getByRole('button', { name: 'This week' }));
    expect(within(grid).getByRole('button', { name: /\(today\)/ }).textContent).toBe('');
    // The habit card counts all time: 1 of the 10 days since 20 Nov.
    expect(screen.getByText('1 / 10 days')).toBeInTheDocument();
    expect(screen.queryByText(/You completed/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous week' }));
    // Days before the habit existed can't be ticked.
    await user.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(
      within(grid).getByRole('button', { name: /Water, Thursday 19 November/ }),
    ).toBeDisabled();
  });

  it('month view: opens a habit calendar where past days can be ticked', async () => {
    const user = await openHabits([habit('w', 'Water')]);
    await user.click(screen.getByRole('button', { name: 'Month' }));
    expect(screen.getByText('November 2026')).toBeInTheDocument();

    // Missed days (20–29 Nov) show a red ✗, like the week grid; today is an empty box.
    const squares = [...document.querySelectorAll<HTMLElement>('[data-habit-color] > span')];
    const missed = squares.filter((sq) => sq.dataset.state === 'missed');
    expect(missed).toHaveLength(10);
    expect(missed.every((sq) => sq.textContent === '✗')).toBe(true);
    const todaySquare = squares.find((sq) => sq.hasAttribute('data-today'))!;
    expect(todaySquare.dataset.state).toBe('open');
    expect(todaySquare.textContent).toBe('');
    // The key below the grid shows the same ✗ for "Missed".
    const key = screen.getByRole('list', { name: 'What the squares mean' });
    expect(within(key).getByText('Missed').closest('li')).toHaveTextContent('✗ Missed');

    await user.click(screen.getByRole('button', { name: /^Water: 0 of 10 days done/ }));
    const calendar = screen.getByRole('dialog', { name: 'Water' });
    await user.click(within(calendar).getByRole('button', { name: /Water, Sunday 29 November/ }));
    expect(await getHabitLogs()).toEqual([
      expect.objectContaining({ habitId: 'w', date: '2026-11-29' }),
    ]);
    expect(within(calendar).getByText('1 / 10 days')).toBeInTheDocument();
    // The current month is the newest one.
    expect(within(calendar).getByRole('button', { name: 'Next month' })).toBeDisabled();
  });

  it('deletes a habit and its history after a warning', async () => {
    await setHabitDone('w', '2026-11-29', true, 1);
    const user = await openHabits([habit('w', 'Water'), habit('r', 'Read', 1)]);
    await user.click(screen.getByRole('button', { name: 'Edit Water' }));
    await user.click(screen.getByRole('button', { name: 'Delete habit' }));
    expect(screen.getByText(/all its history/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect((await getHabits()).map((h) => h.id)).toEqual(['r']);
    expect(await getHabitLogs()).toEqual([]);
    expect(within(todayList()).queryByRole('button', { name: /^Water/ })).not.toBeInTheDocument();
  });

  it('renames a habit and keeps its history', async () => {
    await setHabitDone('w', '2026-11-29', true, 1);
    const user = await openHabits([habit('w', 'Water')]);
    await user.click(screen.getByRole('button', { name: 'Edit Water' }));
    const name = screen.getByLabelText('Habit name');
    await user.clear(name);
    await user.type(name, 'Drink water');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(tickButton(/^Drink water: not done yet\. 🔥 1 day in a row/)).toBeInTheDocument();
    expect(await getHabitLogs()).toHaveLength(1);
  });

  it('changes a habit colour in Edit habit, and uses it on the cards', async () => {
    const user = await openHabits([habit('w', 'Water')]);
    const card = () => tickButton(/^Water/).closest('li')!;
    expect(card()).toHaveAttribute('data-habit-color', 'mint');

    await user.click(screen.getByRole('button', { name: 'Edit Water' }));
    expect(screen.getByRole('radio', { name: 'Mint' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: 'Peach' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect((await getHabits())[0]?.color).toBe('peach');
    expect(card()).toHaveAttribute('data-habit-color', 'peach');
  });

  it('habit cards show the same all-time numbers in the Week and Month views', async () => {
    await setHabitDone('w', '2026-11-21', true, 1);
    await setHabitDone('w', '2026-11-29', true, 1);
    const user = await openHabits([habit('w', 'Water')]);
    expect(screen.getByText('2 / 10 days')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Month' }));
    expect(screen.getByText('2 / 10 days')).toBeInTheDocument();
    // Ticking today adds today to the count.
    await user.click(tickButton(/^Water/));
    expect(screen.getByText('3 / 11 days')).toBeInTheDocument();
    expect(screen.queryByText(/Completion/i)).not.toBeInTheDocument();
  });
});
