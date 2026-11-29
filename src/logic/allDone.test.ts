import { describe, expect, it } from 'vitest';
import type { Session, SubTask, Task } from '../types';
import { dayStats, finishedTheDay } from './allDone';
import { CARD_PALETTE } from './colors';
import { completeTask } from './tasks';

const DAY = '2026-11-29';
const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 10, day, hour, minute).getTime();

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: id,
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: DAY,
  originalPlannedDate: DAY,
  deadline: null,
  color: CARD_PALETTE[0]!,
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
  ...overrides,
});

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

const session = (start: number, end: number): Session => ({
  id: `${start}`,
  taskId: 'a',
  subTaskId: null,
  taskTitle: 'a',
  subTaskTitle: null,
  category: 'official',
  start,
  end,
});

describe('finishedTheDay', () => {
  it('is true when the last card of the day is completed', () => {
    const before = [task('a', { category: 'personal' })];
    const after = [completeTask(before[0]!, at(29, 10))];
    expect(finishedTheDay(before, after, DAY)).toBe(true);
  });

  it('is false while other cards (in either list) are still left', () => {
    const before = [task('a'), task('b', { category: 'personal' })];
    const after = [completeTask(before[0]!, at(29, 10)), before[1]!];
    expect(finishedTheDay(before, after, DAY)).toBe(false);
  });

  it('ignores tasks planned for other days or sitting in the pool', () => {
    const tomorrow = task('t', { plannedDate: '2026-11-30' });
    const pool = task('p', { plannedDate: null });
    const before = [task('a'), tomorrow, pool];
    const after = [completeTask(before[0]!, at(29, 10)), tomorrow, pool];
    expect(finishedTheDay(before, after, DAY)).toBe(true);
  });

  it('counts a card that is on today only because of a sub-task', () => {
    const other = task('o', {
      plannedDate: '2026-12-05',
      subTasks: [sub('s', { plannedDate: DAY })],
    });
    const before = [task('a'), other];
    const after = [completeTask(before[0]!, at(29, 10)), other];
    expect(finishedTheDay(before, after, DAY)).toBe(false);
  });

  it('is false when the day was already empty', () => {
    expect(finishedTheDay([], [], DAY)).toBe(false);
  });
});

describe('dayStats', () => {
  it('counts tasks completed on that day only', () => {
    const tasks = [
      task('a', { status: 'completed', completedAt: at(29, 10) }),
      task('b', { status: 'completed', completedAt: at(29, 23, 59) }),
      task('c', { status: 'completed', completedAt: at(28, 18) }), // yesterday
      task('d'), // not done
    ];
    expect(dayStats(tasks, [], DAY).tasksDone).toBe(2);
  });

  it('adds up focused time, counting only the part of a session inside the day', () => {
    const sessions = [
      session(at(29, 9), at(29, 9, 25)), // 25 min
      session(at(29, 14), at(29, 15)), // 60 min
      session(at(28, 23, 50), at(29, 0, 10)), // 10 min after midnight
      session(at(29, 23, 45), at(30, 0, 30)), // 15 min before midnight
      session(at(30, 9), at(30, 10)), // tomorrow: not counted
    ];
    expect(dayStats([], sessions, DAY).focusedMs).toBe((25 + 60 + 10 + 15) * 60_000);
  });
});
