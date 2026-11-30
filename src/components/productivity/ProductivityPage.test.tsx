// The Productivity tab, tested through the real app with "now" fixed to Mon 30 Nov 2026, 4 PM.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { addSession, saveActiveTimer, saveTask } from '../../storage';
import type { Session, Task } from '../../types';

const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 10, day, hour, minute).getTime();

const session = (
  id: string,
  start: number,
  end: number,
  extra: Partial<Session> = {},
): Session => ({
  id,
  taskId: 't1',
  subTaskId: null,
  taskTitle: 'Prepare client report',
  subTaskTitle: null,
  category: 'official',
  start,
  end,
  ...extra,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 30, 16, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

async function openProductivity(sessions: Session[] = []) {
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
  for (const s of sessions) await addSession(s);
  const user = userEvent.setup();
  render(
    <AppDataProvider>
      <App />
    </AppDataProvider>,
  );
  await user.click(await screen.findByRole('button', { name: 'Productivity' }));
  return user;
}

const timeline = () => screen.getByRole('region', { name: 'Timeline' });
const summary = () => screen.getByRole('region', { name: 'Summary' });

describe('Productivity tab', () => {
  it('shows a friendly message on a day with no focus time', async () => {
    await openProductivity();
    expect(screen.getByText(/No focus time on this day yet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled();
  });

  it("shows today's sessions as blocks with the break between them, and the totals", async () => {
    await openProductivity([
      session('a', at(30, 9), at(30, 9, 25)),
      // Paused for 15 minutes, then went on with a personal task.
      session('b', at(30, 9, 40), at(30, 10, 40), {
        taskId: 't2',
        taskTitle: 'Gym',
        category: 'personal',
      }),
    ]);

    const blocks = within(timeline()).getAllByRole('listitem', { name: /to/ });
    expect(blocks.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Prepare client report, Official, 9:00 AM to 9:25 AM, 25 min',
      'Gym, Personal, 9:40 AM to 10:40 AM, 1 h',
    ]);
    expect(within(timeline()).getByText('Break · 15 min')).toBeInTheDocument();

    // Each tile is a term (dt) followed by its value (dd).
    const tile = (term: string) =>
      within(summary())
        .getAllByRole('term')
        .find((dt) => dt.textContent === term)!.nextSibling;
    expect(tile('Focused time')).toHaveTextContent('1 h 25 min');
    expect(tile('Official')).toHaveTextContent('25 min');
    expect(tile('Personal')).toHaveTextContent('1 h');
    expect(tile('Habits done')).toHaveTextContent('–');
  });

  it('goes back to an earlier day, and the weekly chart picks a day too', async () => {
    const user = await openProductivity([
      session('old', at(27, 14), at(27, 15)), // Friday 27 Nov
      session('mon', at(30, 9), at(30, 10)), // Monday 30 Nov (today)
    ]);

    await user.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(screen.getByText('Yesterday')).toBeInTheDocument();
    expect(screen.getByText(/No focus time on this day yet/)).toBeInTheDocument();

    // The chart shows the week of the chosen day (23–29 Nov); click Friday's bar.
    await user.click(screen.getByRole('button', { name: 'Fri 27 Nov: 1 h' }));
    expect(screen.getByText('Friday, 27 November')).toBeInTheDocument();
    expect(within(timeline()).getByRole('listitem', { name: /2:00 PM to 3:00 PM/ })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Back to today' }));
    expect(screen.getByRole('button', { name: 'Mon 30 Nov: 1 h' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // Days later this week are in the future, so they can't be picked.
    expect(screen.getByRole('button', { name: 'Tue 1 Dec: no focus time' })).toBeDisabled();
  });

  it('grows the timeline to show a session at 1 AM', async () => {
    await openProductivity([session('night', at(30, 1), at(30, 1, 45))]);
    expect(within(timeline()).getByText('1 AM')).toBeInTheDocument();
    expect(within(timeline()).queryByText('12 AM')).toBeInTheDocument(); // midnight at the end
  });

  // Owner's Sprint 6 test: 1-minute sessions merged into one thin line, no Running tag.
  it('keeps very short sessions apart and shows the Running tag', async () => {
    const task: Task = {
      id: 't1',
      title: 'Prepare client report',
      notes: '',
      category: 'official',
      priority: 'medium',
      plannedDate: '2026-11-30',
      originalPlannedDate: '2026-11-30',
      deadline: null,
      color: { bg: '#DBEAFE', label: '#2563EB' },
      order: 0,
      subTasks: [],
      status: 'active',
      createdAt: at(30, 8),
      completedAt: null,
      rolloverCount: 0,
    };
    await saveTask(task);
    // Running since 3:58 PM ("now" is 4:00 PM).
    await saveActiveTimer({
      taskId: 't1',
      subTaskId: null,
      status: 'running',
      segmentStart: at(30, 15, 58),
      runStartedAt: at(30, 15, 50),
    });
    await openProductivity([
      session('a', at(30, 15, 50), at(30, 15, 51)),
      session('b', at(30, 15, 52), at(30, 15, 53)),
    ]);

    const blocks = within(timeline()).getAllByRole('listitem', { name: /to/ });
    expect(blocks).toHaveLength(3);
    const tops = blocks.map((b) => parseFloat(b.style.top));
    const heights = blocks.map((b) => parseFloat(b.style.height));
    // Each block starts below the end of the one before (no overlap, no merging).
    expect(tops[1]).toBeGreaterThan(tops[0]! + heights[0]!);
    expect(tops[2]).toBeGreaterThan(tops[1]! + heights[1]!);
    expect(heights.every((h) => h >= 24)).toBe(true);
    expect(within(blocks[2]!).getByText('Running')).toBeInTheDocument();
  });
});
