import { describe, expect, it } from 'vitest';
import type { ActiveTimer, Session } from '../types';
import { showBoardHint } from './hints';

const session = (id: string): Session => ({
  id,
  taskId: 't1',
  subTaskId: null,
  taskTitle: 'Report',
  subTaskTitle: null,
  category: 'official',
  start: 0,
  end: 60_000,
});

const timer: ActiveTimer = {
  taskId: 't1',
  subTaskId: null,
  status: 'running',
  segmentStart: 0,
  runStartedAt: 0,
};

describe('showBoardHint', () => {
  it('shows the hint to a brand-new user', () => {
    expect(showBoardHint([], null)).toBe(true);
  });

  it('still shows it after 1 or 2 uses of the timer', () => {
    expect(showBoardHint([session('a')], null)).toBe(true);
    expect(showBoardHint([session('a')], timer)).toBe(true);
  });

  it('hides it once the timer has been used 3 times', () => {
    expect(showBoardHint([session('a'), session('b'), session('c')], null)).toBe(false);
    expect(showBoardHint([session('a'), session('b')], timer)).toBe(false);
  });
});
