// Moving a task to the other category by dragging it onto the other button of the
// "Official | Personal" switch (owner's round 3: the side strip is gone).
// jsdom has no real layout, so each element gets a pretend position on screen.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../../App';
import { AppDataProvider } from '../../state/AppDataContext';
import { CARD_PALETTE } from '../../logic/colors';
import { getTasks, saveTasks } from '../../storage';
import type { Task } from '../../types';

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

/** Pretend layout: the switch's Personal button at the top right, the board below. */
function rectFor(el: Element): DOMRect {
  const box = (x: number, y: number, w: number, h: number) =>
    ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }) as DOMRect;
  const label = el.getAttribute('aria-label') ?? '';
  if (label.startsWith('Personal (')) return box(600, 10, 120, 44);
  if (label.startsWith('Official (')) return box(480, 10, 120, 44);
  if (label === 'Official tasks') return box(0, 150, 1000, 600);
  if (el.tagName === 'ARTICLE') {
    const index = [...document.querySelectorAll('article')].indexOf(el as HTMLElement);
    return box(20, 200 + index * 120, 240, 100);
  }
  return box(0, 0, 0, 0);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 29, 9, 0));
  localStorage.setItem('focusflow:user', JSON.stringify({ name: 'Priya', onboardedAt: 1 }));
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return rectFor(this);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('drag a task onto the other Official | Personal button', () => {
  it('highlights the Personal button with "Drop to move", and dropping moves the task there', async () => {
    await saveTasks([
      task('Report'),
      task('Email', { order: 1 }),
      task('Gym', { category: 'personal' }),
    ]);
    render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await screen.findByRole('button', { name: 'Today, 29 Nov' });
    const switchGroup = screen.getByRole('group', { name: 'Focus mode' });
    expect(
      within(switchGroup).getByRole('button', { name: 'Personal (1 task)' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Drop to move')).not.toBeInTheDocument();

    // Press on the "Report" card and move the mouse (more than 6px starts a drag).
    const card = screen.getByText('Report').closest('article')!;
    fireEvent.mouseDown(card, { button: 0, clientX: 50, clientY: 220 });
    fireEvent.mouseMove(document, { clientX: 70, clientY: 230 });
    // While dragging: the OTHER button (Personal) says "Drop to move"; Official doesn't.
    expect(await screen.findByText('Drop to move')).toBeInTheDocument();
    expect(within(switchGroup).getByRole('button', { name: /^Personal/ })).toHaveTextContent(
      'Drop to move',
    );

    // Move over the Personal button and let go.
    fireEvent.mouseMove(document, { clientX: 650, clientY: 30 });
    await act(async () => {
      fireEvent.mouseUp(document, { clientX: 650, clientY: 30 });
    });

    const saved = await getTasks();
    expect(saved.find((t) => t.id === 'Report')?.category).toBe('personal');
    expect(saved.find((t) => t.id === 'Email')?.category).toBe('official');
    expect(screen.queryByText('Report')).not.toBeInTheDocument(); // it left the Official list
    expect(
      within(switchGroup).getByRole('button', { name: 'Personal (2 tasks)' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Drop to move')).not.toBeInTheDocument();
  });

  it('dropping back on the list (not on the switch) keeps the task where it was', async () => {
    await saveTasks([task('Report'), task('Gym', { category: 'personal' })]);
    render(
      <AppDataProvider>
        <App />
      </AppDataProvider>,
    );
    await screen.findByRole('button', { name: 'Today, 29 Nov' });
    const card = screen.getByText('Report').closest('article')!;
    fireEvent.mouseDown(card, { button: 0, clientX: 50, clientY: 220 });
    fireEvent.mouseMove(document, { clientX: 70, clientY: 230 });
    await screen.findByText('Drop to move');
    fireEvent.mouseMove(document, { clientX: 300, clientY: 500 });
    await act(async () => {
      fireEvent.mouseUp(document, { clientX: 300, clientY: 500 });
    });
    expect((await getTasks()).find((t) => t.id === 'Report')?.category).toBe('official');
  });
});
