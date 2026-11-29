import { describe, expect, it } from 'vitest';
import type { Task } from '../types';
import { CARD_PALETTE } from './colors';
import {
  createTask,
  groupPoolTasks,
  poolCount,
  scheduleTask,
  validateSubTaskDates,
  validateTaskDates,
  type TaskDraft,
} from './tasks';

let counter = 0;
const ids = () => `id-${++counter}`;

const draft = (overrides: Partial<TaskDraft> = {}): TaskDraft => ({
  title: '  Prepare client report ',
  plannedDate: '2026-11-29',
  deadline: '2026-11-30',
  category: 'official',
  subTasks: [],
  ...overrides,
});

const make = (overrides: Partial<TaskDraft> = {}, existing: Task[] = [], createdAt = 1000) =>
  createTask(draft(overrides), { now: createdAt, existing, newId: ids, random: () => 0 });

describe('validateTaskDates', () => {
  it('accepts a deadline on or after the planned day', () => {
    expect(validateTaskDates('2026-11-29', '2026-11-29')).toBeNull();
    expect(validateTaskDates('2026-11-29', '2026-12-05')).toBeNull();
  });
  it('accepts missing dates', () => {
    expect(validateTaskDates(null, null)).toBeNull();
    expect(validateTaskDates(null, '2026-12-05')).toBeNull();
  });
  it('rejects a deadline before the planned day', () => {
    expect(validateTaskDates('2026-11-29', '2026-11-28')).toMatch(/can't be before/);
  });
});

describe('validateSubTaskDates', () => {
  it('accepts sub-tasks inside the main deadline', () => {
    expect(
      validateSubTaskDates({ plannedDate: null, deadline: '2026-11-30' }, '2026-11-30'),
    ).toBeNull();
    expect(validateSubTaskDates({ plannedDate: null, deadline: null }, '2026-11-30')).toBeNull();
  });
  it('rejects a sub-task deadline after the main deadline', () => {
    expect(
      validateSubTaskDates({ plannedDate: null, deadline: '2026-12-01' }, '2026-11-30'),
    ).toMatch(/after the main task/);
  });
  it('rejects a sub-task planned after the main deadline', () => {
    expect(
      validateSubTaskDates({ plannedDate: '2026-12-02', deadline: null }, '2026-11-30'),
    ).toMatch(/planned after/);
  });
  it('rejects a sub-task whose own dates are backwards', () => {
    expect(
      validateSubTaskDates({ plannedDate: '2026-11-30', deadline: '2026-11-29' }, null),
    ).toMatch(/before its planned day/);
  });
});

describe('createTask', () => {
  it('fills in all fields', () => {
    const task = make({
      subTasks: [{ title: ' Collect data ', plannedDate: null, deadline: null }],
    });
    expect(task).toMatchObject({
      title: 'Prepare client report',
      category: 'official',
      plannedDate: '2026-11-29',
      originalPlannedDate: '2026-11-29',
      deadline: '2026-11-30',
      status: 'active',
      order: 0,
      rolloverCount: 0,
      completedAt: null,
      createdAt: 1000,
      notes: '',
    });
    expect(task.subTasks).toEqual([
      expect.objectContaining({ title: 'Collect data', done: false, order: 0, plannedDate: null }),
    ]);
    expect(CARD_PALETTE).toContainEqual(task.color);
  });

  it('puts a new card at the bottom of its column, with a different colour from the card above', () => {
    const first = make();
    const second = make({}, [first]);
    expect(second.order).toBe(first.order + 1);
    expect(second.color).not.toEqual(first.color);
  });

  it('only looks at cards in the same column', () => {
    const official = make();
    const personal = make({ category: 'personal' }, [official]);
    expect(personal.order).toBe(0);
  });

  it('allows a task with no dates (stays in the pool)', () => {
    const task = make({ plannedDate: null, deadline: null });
    expect(task.plannedDate).toBeNull();
    expect(task.originalPlannedDate).toBeNull();
  });
});

describe('scheduleTask', () => {
  it('sets the first planned date only once', () => {
    const unscheduled = make({ plannedDate: null });
    const scheduled = scheduleTask(unscheduled, '2026-12-03');
    expect(scheduled.plannedDate).toBe('2026-12-03');
    expect(scheduled.originalPlannedDate).toBe('2026-12-03');

    const moved = scheduleTask(scheduled, '2026-12-05');
    expect(moved.plannedDate).toBe('2026-12-05');
    expect(moved.originalPlannedDate).toBe('2026-12-03');
  });
});

describe('groupPoolTasks', () => {
  it('splits tasks into unscheduled, today and upcoming, and hides completed ones', () => {
    const none = make({ title: 'none', plannedDate: null, deadline: null });
    const past = make({ title: 'past', plannedDate: '2026-11-27' });
    const today = make({ title: 'today', plannedDate: '2026-11-29' });
    const later = make({ title: 'later', plannedDate: '2026-12-10', deadline: null });
    const soon = make({ title: 'soon', plannedDate: '2026-12-01', deadline: null });
    const done: Task = { ...make({ title: 'done' }), status: 'completed' };

    const groups = groupPoolTasks([none, past, today, later, soon, done], '2026-11-29');
    const titles = (list: Task[]) => list.map((t) => t.title);
    expect(titles(groups.unscheduled)).toEqual(['none']);
    expect(titles(groups.today)).toEqual(['past', 'today']);
    expect(titles(groups.upcoming)).toEqual(['soon', 'later']);
    expect(poolCount([none, past, today, later, soon, done])).toBe(5);
  });
});
