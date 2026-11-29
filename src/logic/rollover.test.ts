import { describe, expect, it } from 'vitest';
import type { SubTask, Task } from '../types';
import { rollover } from './rollover';

const sub = (overrides: Partial<SubTask> = {}): SubTask => ({
  id: 's1',
  title: 'Sub',
  plannedDate: null,
  deadline: null,
  done: false,
  completedAt: null,
  order: 0,
  ...overrides,
});

const task = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Task',
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: '2026-11-28',
  originalPlannedDate: '2026-11-28',
  deadline: null,
  color: { bg: '#DBEAFE', label: '#2563EB' },
  order: 0,
  subTasks: [],
  status: 'active',
  createdAt: 1,
  completedAt: null,
  rolloverCount: 0,
  ...overrides,
});

describe('rollover', () => {
  it('moves yesterday\'s unfinished task to today ("From yesterday")', () => {
    const [moved] = rollover([task()], '2026-11-29');
    expect(moved).toMatchObject({
      plannedDate: '2026-11-29',
      rolloverCount: 1,
      originalPlannedDate: '2026-11-28', // never changes
    });
  });

  it('counts every missed day ("Rolled over 3×")', () => {
    const [moved] = rollover([task({ plannedDate: '2026-11-26' })], '2026-11-29');
    expect(moved!.rolloverCount).toBe(3);
  });

  it('adds to an existing count', () => {
    const [moved] = rollover([task({ rolloverCount: 2 })], '2026-11-29');
    expect(moved!.rolloverCount).toBe(3);
  });

  it('leaves today, future, unscheduled and completed tasks alone', () => {
    const tasks = [
      task({ id: 'today', plannedDate: '2026-11-29' }),
      task({ id: 'future', plannedDate: '2026-12-05' }),
      task({ id: 'none', plannedDate: null }),
      task({ id: 'done', status: 'completed' }),
    ];
    expect(rollover(tasks, '2026-11-29')).toEqual([]);
  });

  it('is safe to run twice on the same day', () => {
    const first = rollover([task()], '2026-11-29');
    expect(rollover(first, '2026-11-29')).toEqual([]);
  });

  it('moves unfinished sub-tasks with their own earlier date, but not finished ones', () => {
    const t = task({
      plannedDate: '2026-11-30', // the main task is planned for later
      subTasks: [
        sub({ id: 'late', plannedDate: '2026-11-27' }),
        sub({ id: 'doneLate', plannedDate: '2026-11-27', done: true }),
        sub({ id: 'noDate', plannedDate: null }),
      ],
    });
    const [moved] = rollover([t], '2026-11-29');
    expect(moved!.plannedDate).toBe('2026-11-30');
    expect(moved!.rolloverCount).toBe(0);
    expect(moved!.subTasks.map((s) => [s.id, s.plannedDate])).toEqual([
      ['late', '2026-11-29'],
      ['doneLate', '2026-11-27'],
      ['noDate', null],
    ]);
  });

  it('does not change the original task objects', () => {
    const original = task();
    rollover([original], '2026-11-29');
    expect(original.plannedDate).toBe('2026-11-28');
  });
});

describe('rollover and priority', () => {
  it('keeps the priority', () => {
    const [moved] = rollover([task({ priority: 'high' })], '2026-11-30');
    expect(moved!.priority).toBe('high');
  });
});
