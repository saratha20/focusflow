import { describe, expect, it } from 'vitest';
import type { ActiveTimer, SubTask, Task } from '../types';
import { CARD_PALETTE } from './colors';
import { checkSelection, clickTaskAction, pickableSubTasks, sameSelection } from './selection';

const TODAY = '2026-11-30';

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

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: id,
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: TODAY,
  originalPlannedDate: TODAY,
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

const timer = (taskId: string, status: ActiveTimer['status'] = 'running'): ActiveTimer => ({
  taskId,
  subTaskId: null,
  status,
  segmentStart: status === 'running' ? 1 : null,
  runStartedAt: 1,
});

describe('pickableSubTasks', () => {
  it('lists only unfinished sub-tasks, in checklist order', () => {
    const t = task('Report', {
      subTasks: [
        sub('Charts', { order: 2 }),
        sub('Data', { order: 0 }),
        sub('Old', { done: true }),
      ],
    });
    expect(pickableSubTasks(t).map((s) => s.id)).toEqual(['Data', 'Charts']);
  });
});

describe('checkSelection', () => {
  const report = task('Report', { subTasks: [sub('Data'), sub('Charts', { done: true })] });

  it('keeps a valid selection as it is', () => {
    const sel = { taskId: 'Report', subTaskId: 'Data' };
    expect(checkSelection(sel, [report], TODAY)).toBe(sel);
    expect(checkSelection({ taskId: 'Report', subTaskId: null }, [report], TODAY)).toEqual({
      taskId: 'Report',
      subTaskId: null,
    });
  });

  it('nothing selected stays nothing', () => {
    expect(checkSelection(null, [report], TODAY)).toBeNull();
  });

  it('is cleared when the task is completed', () => {
    const done = { ...report, status: 'completed' as const };
    expect(checkSelection({ taskId: 'Report', subTaskId: null }, [done], TODAY)).toBeNull();
  });

  it('is cleared when the task is deleted (no longer in the list)', () => {
    expect(checkSelection({ taskId: 'Report', subTaskId: null }, [], TODAY)).toBeNull();
  });

  it('is cleared when the task is moved off today', () => {
    const moved = { ...report, plannedDate: '2026-12-03' };
    expect(checkSelection({ taskId: 'Report', subTaskId: null }, [moved], TODAY)).toBeNull();
  });

  it('stays when the task is on today only because of a sub-task planned today', () => {
    const later = task('Plan', {
      plannedDate: '2026-12-05',
      subTasks: [sub('Book venue', { plannedDate: TODAY })],
    });
    expect(checkSelection({ taskId: 'Plan', subTaskId: null }, [later], TODAY)).not.toBeNull();
  });

  it('falls back to the whole task when the chosen sub-task is ticked or removed', () => {
    expect(checkSelection({ taskId: 'Report', subTaskId: 'Charts' }, [report], TODAY)).toEqual({
      taskId: 'Report',
      subTaskId: null,
    });
    expect(checkSelection({ taskId: 'Report', subTaskId: 'Gone' }, [report], TODAY)).toEqual({
      taskId: 'Report',
      subTaskId: null,
    });
  });
});

describe('sameSelection', () => {
  it('compares task and sub-task', () => {
    expect(sameSelection(null, null)).toBe(true);
    expect(sameSelection(null, { taskId: 'A', subTaskId: null })).toBe(false);
    expect(sameSelection({ taskId: 'A', subTaskId: 'x' }, { taskId: 'A', subTaskId: 'x' })).toBe(
      true,
    );
    expect(sameSelection({ taskId: 'A', subTaskId: 'x' }, { taskId: 'A', subTaskId: null })).toBe(
      false,
    );
  });
});

describe('clickTaskAction', () => {
  it('selects when no timer exists', () => {
    expect(clickTaskAction(null, 'Report')).toBe('select');
  });

  it('does nothing when the timer is already on that task (running or paused)', () => {
    expect(clickTaskAction(timer('Report'), 'Report')).toBe('nothing');
    expect(clickTaskAction(timer('Report', 'paused'), 'Report')).toBe('nothing');
  });

  it('asks before switching when the timer is on another task (running or paused)', () => {
    expect(clickTaskAction(timer('Email'), 'Report')).toBe('askSwitch');
    expect(clickTaskAction(timer('Email', 'paused'), 'Report')).toBe('askSwitch');
  });
});
