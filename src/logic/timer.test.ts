import { describe, expect, it } from 'vitest';
import type { Session, Task } from '../types';
import { CARD_PALETTE } from './colors';
import {
  elapsedMs,
  finishSegment,
  formatClock,
  formatDuration,
  pauseTimer,
  resumeTimer,
  startTimer,
  stopTimer,
  timeSpentMs,
  workName,
} from './timer';

const SEC = 1000;
const MIN = 60 * SEC;

const task: Task = {
  id: 't1',
  title: 'Prepare Q4 client report',
  notes: '',
  category: 'official',
  priority: 'medium',
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-29',
  deadline: null,
  color: CARD_PALETTE[0]!,
  order: 0,
  subTasks: [
    {
      id: 's1',
      title: 'Collect sales data',
      plannedDate: null,
      deadline: null,
      done: false,
      completedAt: null,
      order: 0,
    },
  ],
  status: 'active',
  createdAt: 0,
  completedAt: null,
  rolloverCount: 0,
};

let n = 0;
const ids = () => `session-${++n}`;

describe('start / pause / resume / stop', () => {
  it('start creates a running timer that began now', () => {
    expect(startTimer('t1', null, 1000)).toEqual({
      taskId: 't1',
      subTaskId: null,
      status: 'running',
      segmentStart: 1000,
      runStartedAt: 1000,
    });
  });

  it('pause saves the work so far as a session, with copies of the names', () => {
    const timer = startTimer('t1', 's1', 0);
    const { timer: paused, session } = pauseTimer(timer, task, 10 * MIN, ids);
    expect(paused).toMatchObject({ status: 'paused', segmentStart: null, runStartedAt: 0 });
    expect(session).toMatchObject({
      taskId: 't1',
      subTaskId: 's1',
      taskTitle: 'Prepare Q4 client report',
      subTaskTitle: 'Collect sales data',
      category: 'official',
      start: 0,
      end: 10 * MIN,
    });
  });

  it('pausing twice does nothing the second time', () => {
    const { timer: paused } = pauseTimer(startTimer('t1', null, 0), task, MIN, ids);
    expect(pauseTimer(paused!, task, 5 * MIN, ids)).toEqual({ timer: paused, session: null });
  });

  it('resume starts a new stretch of work; resuming a running timer changes nothing', () => {
    const { timer: paused } = pauseTimer(startTimer('t1', null, 0), task, MIN, ids);
    const resumed = resumeTimer(paused!, 5 * MIN);
    expect(resumed).toMatchObject({ status: 'running', segmentStart: 5 * MIN, runStartedAt: 0 });
    expect(resumeTimer(resumed, 9 * MIN)).toBe(resumed);
  });

  it('stop removes the timer and saves the running stretch', () => {
    const { timer, session } = stopTimer(startTimer('t1', null, 0), task, 3 * MIN, ids);
    expect(timer).toBeNull();
    expect(session).toMatchObject({ start: 0, end: 3 * MIN, subTaskId: null, subTaskTitle: null });
  });

  it('stopping a paused timer saves nothing new (the pause already saved it)', () => {
    const { timer: paused } = pauseTimer(startTimer('t1', null, 0), task, MIN, ids);
    expect(stopTimer(paused!, task, 10 * MIN, ids)).toEqual({ timer: null, session: null });
  });

  it('no session is made if no time has passed', () => {
    expect(finishSegment(startTimer('t1', null, 500), task, 500, ids)).toBeNull();
  });
});

describe('elapsedMs (the clock on the timer bar)', () => {
  it('counts running time', () => {
    expect(elapsedMs(startTimer('t1', null, 0), [], 42 * MIN)).toBe(42 * MIN);
  });

  it('does NOT count paused time', () => {
    // Work 10 min, pause for 30 min, work 5 more min.
    let sessions: Session[] = [];
    const first = pauseTimer(startTimer('t1', null, 0), task, 10 * MIN, ids);
    sessions = [...sessions, first.session!];
    const resumed = resumeTimer(first.timer!, 40 * MIN);
    expect(elapsedMs(first.timer!, sessions, 39 * MIN)).toBe(10 * MIN); // while paused
    expect(elapsedMs(resumed, sessions, 45 * MIN)).toBe(15 * MIN);
  });

  it('survives a page refresh: the saved timer + sessions give the same answer', () => {
    const first = pauseTimer(startTimer('t1', null, 0), task, 10 * MIN, ids);
    const resumed = resumeTimer(first.timer!, 20 * MIN);
    // "Refresh": everything is turned into text and read back, as storage does.
    const savedTimer = JSON.parse(JSON.stringify(resumed));
    const savedSessions = JSON.parse(JSON.stringify([first.session]));
    expect(elapsedMs(savedTimer, savedSessions, 25 * MIN)).toBe(15 * MIN);
  });

  it('ignores sessions from earlier runs and from other tasks or sub-tasks', () => {
    const old: Session = { ...finishSegment(startTimer('t1', null, 0), task, MIN, ids)! };
    const other: Session = { ...old, id: 'x', taskId: 't2', start: 10 * MIN, end: 20 * MIN };
    const sub: Session = { ...old, id: 'y', subTaskId: 's1', start: 10 * MIN, end: 20 * MIN };
    const timer = startTimer('t1', null, 5 * MIN);
    expect(elapsedMs(timer, [old, other, sub], 6 * MIN)).toBe(MIN);
  });
});

describe('timeSpentMs (total time on a task, all days)', () => {
  const s = (taskId: string, subTaskId: string | null, start: number, end: number): Session => ({
    id: `${taskId}-${start}`,
    taskId,
    subTaskId,
    taskTitle: '',
    subTaskTitle: null,
    category: 'official',
    start,
    end,
  });
  const sessions = [s('t1', null, 0, 10 * MIN), s('t1', 's1', 0, 5 * MIN), s('t2', null, 0, MIN)];

  it('adds up every session of the task, including its sub-tasks', () => {
    expect(timeSpentMs(sessions, 't1')).toBe(15 * MIN);
  });

  it('can count just one sub-task', () => {
    expect(timeSpentMs(sessions, 't1', 's1')).toBe(5 * MIN);
  });
});

describe('formatting', () => {
  it('formatClock shows HH:MM:SS', () => {
    expect(formatClock(0)).toBe('00:00:00');
    expect(formatClock(42 * MIN + 18 * SEC + 999)).toBe('00:42:18');
    expect(formatClock(3 * 3600 * SEC + 5 * SEC)).toBe('03:00:05');
  });

  it('formatDuration reads nicely', () => {
    expect(formatDuration(45 * SEC)).toBe('45 sec');
    expect(formatDuration(42 * MIN + 29 * SEC)).toBe('42 min');
    // Rounded to the nearest minute everywhere: 1:14 → 1 min, 2:34 → 3 min, 3:48 → 4 min.
    expect(formatDuration(MIN + 14 * SEC)).toBe('1 min');
    expect(formatDuration(2 * MIN + 34 * SEC)).toBe('3 min');
    expect(formatDuration(3 * MIN + 48 * SEC)).toBe('4 min');
    expect(formatDuration(59 * MIN + 45 * SEC)).toBe('1 h');
    expect(formatDuration(65 * MIN)).toBe('1 h 5 min');
    expect(formatDuration(120 * MIN)).toBe('2 h');
  });
});

describe('workName', () => {
  it('shows "Task › Sub-task" when timing a sub-task', () => {
    expect(workName(task, 's1')).toBe('Prepare Q4 client report › Collect sales data');
    expect(workName(task, null)).toBe('Prepare Q4 client report');
    expect(workName(undefined, null)).toBe('this task');
  });
});
