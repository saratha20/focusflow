import { describe, expect, it } from 'vitest';
import type { ActiveTimer, Habit, HabitLog, Session, Task } from '../types';
import {
  chartMaxHours,
  dayLabel,
  daySummary,
  formatHourMark,
  formatHours,
  liveSession,
  placeBlocks,
  timelineBlocks,
  timelineHours,
  weeklyTotals,
} from './productivity';

/** A moment on a day in Nov/Dec 2026, local time. */
const at = (day: number, hour: number, minute = 0, month = 10) =>
  new Date(2026, month, day, hour, minute).getTime();

const session = (
  id: string,
  start: number,
  end: number,
  extra: Partial<Session> = {},
): Session => ({
  id,
  taskId: 't1',
  subTaskId: null,
  taskTitle: 'Write report',
  subTaskTitle: null,
  category: 'official',
  start,
  end,
  ...extra,
});

const task = (id: string, extra: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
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
  createdAt: at(1, 9),
  completedAt: null,
  rolloverCount: 0,
  ...extra,
});

const habit = (id: string, createdDay: number): Habit => ({
  id,
  name: id,
  emoji: null,
  color: 'mint',
  createdAt: at(createdDay, 8),
  order: 0,
});

describe('timelineBlocks', () => {
  it('makes one block per session, earliest first, with minutes from midnight', () => {
    const blocks = timelineBlocks(
      [
        session('b', at(30, 14), at(30, 15, 30), {
          category: 'personal',
          taskTitle: 'Gym',
        }),
        session('a', at(30, 9), at(30, 9, 25), { subTaskTitle: 'Collect data' }),
      ],
      '2026-11-30',
    );
    expect(blocks.map((b) => [b.id, b.title, b.category, b.startMinute, b.endMinute])).toEqual([
      ['a', 'Write report › Collect data', 'official', 9 * 60, 9 * 60 + 25],
      ['b', 'Gym', 'personal', 14 * 60, 15 * 60 + 30],
    ]);
  });

  it('leaves out sessions from other days', () => {
    expect(timelineBlocks([session('a', at(29, 9), at(29, 10))], '2026-11-30')).toEqual([]);
  });

  it('splits a session that crosses midnight between the two days', () => {
    const late = session('late', at(29, 23), at(30, 1));
    const [before] = timelineBlocks([late], '2026-11-29');
    const [after] = timelineBlocks([late], '2026-11-30');

    expect(before).toMatchObject({ startMinute: 23 * 60, endMinute: 24 * 60, intoNextDay: true });
    expect(before!.fromPreviousDay).toBe(false);
    expect(after).toMatchObject({ startMinute: 0, endMinute: 60, fromPreviousDay: true });
    expect(after!.intoNextDay).toBe(false);
  });
});

describe('timelineHours', () => {
  it('uses the usual 6 AM – 12 AM range on a day with no sessions', () => {
    expect(timelineHours([], 6, 24)).toEqual({ startHour: 6, endHour: 24 });
  });

  it('zooms in on the worked hours, plus one hour either side', () => {
    const blocks = timelineBlocks(
      [session('a', at(30, 9, 51), at(30, 9, 53)), session('b', at(30, 13), at(30, 14, 10))],
      '2026-11-30',
    );
    expect(timelineHours(blocks, 6, 24)).toEqual({ startHour: 8, endHour: 16 });
  });

  it('shows a session at 1 AM (decision 19), never going outside the day', () => {
    const night = timelineBlocks([session('a', at(30, 0, 30), at(30, 1))], '2026-11-30');
    expect(timelineHours(night, 6, 24)).toEqual({ startHour: 0, endHour: 2 });
    const late = timelineBlocks([session('a', at(30, 23), at(30, 23, 50))], '2026-11-30');
    expect(timelineHours(late, 6, 24)).toEqual({ startHour: 22, endHour: 24 });
  });
});

describe('placeBlocks', () => {
  const options = {
    hourPx: 60, // 1 px per minute keeps the sums easy
    minHeight: 24,
    liveMinHeight: 44,
    spacing: 4,
    minBreakMs: 5 * 60_000,
  };
  const place = (sessions: Session[]) =>
    placeBlocks(timelineBlocks(sessions, '2026-11-30'), 6, options);

  it('puts long blocks at their clock time and size', () => {
    const [a] = place([session('a', at(30, 9), at(30, 10))]);
    expect(a).toMatchObject({ top: 180, height: 60, breakBefore: null });
  });

  it('keeps two 1-minute sessions with a 1-minute pause apart (owner test, Sprint 6)', () => {
    const [a, b] = place([
      session('a', at(30, 9), at(30, 9, 1)),
      session('b', at(30, 9, 2), at(30, 9, 3)),
    ]);
    expect(a).toMatchObject({ top: 180, height: 24 }); // tall enough for the name
    expect(b!.top).toBe(180 + 24 + 4); // pushed down, with a clear space between
    expect(b!.breakBefore).toBeNull(); // 1 min is too short to label
  });

  it('gives the running block room for its Running tag', () => {
    const live = session('live', at(30, 9), at(30, 9, 1));
    expect(place([live])[0]!.height).toBe(44);
  });

  it('labels breaks of 5 minutes or more, with the space between the blocks', () => {
    const [, b] = place([
      session('a', at(30, 9), at(30, 9, 25)),
      session('b', at(30, 9, 40), at(30, 10)),
    ]);
    expect(b!.breakBefore).toEqual({ ms: 15 * 60_000, top: 205, height: 15 });
  });
});

describe('liveSession', () => {
  const running: ActiveTimer = {
    taskId: 't1',
    subTaskId: 's1',
    status: 'running',
    segmentStart: at(30, 10),
    runStartedAt: at(30, 9),
  };
  const tasks = [
    task('t1', {
      title: 'Report',
      subTasks: [
        {
          id: 's1',
          title: 'Charts',
          plannedDate: null,
          deadline: null,
          done: false,
          completedAt: null,
          order: 0,
        },
      ],
    }),
  ];

  it('turns the running stretch into a session that ends now', () => {
    expect(liveSession(running, tasks, at(30, 10, 30))).toMatchObject({
      id: 'live',
      taskTitle: 'Report',
      subTaskTitle: 'Charts',
      start: at(30, 10),
      end: at(30, 10, 30),
    });
  });

  it('is null while paused, with no timer, or when the task is gone', () => {
    const paused: ActiveTimer = { ...running, status: 'paused', segmentStart: null };
    expect(liveSession(paused, tasks, at(30, 11))).toBeNull();
    expect(liveSession(null, tasks, at(30, 11))).toBeNull();
    expect(liveSession(running, [], at(30, 11))).toBeNull();
  });

  it('shows up as a live block on the timeline', () => {
    const live = liveSession(running, tasks, at(30, 10, 30))!;
    expect(timelineBlocks([live], '2026-11-30')[0]!.live).toBe(true);
  });
});

describe('daySummary', () => {
  const sessions = [
    session('a', at(30, 9), at(30, 10), { taskId: 't1' }), // 60 min official
    session('b', at(30, 11), at(30, 11, 30), {
      taskId: 't2',
      taskTitle: 'Gym',
      category: 'personal',
    }), // 30 min personal
    session('c', at(30, 14), at(30, 14, 20), { taskId: 't1', subTaskTitle: 'Charts' }), // 20 min
    session('old', at(29, 23, 30), at(30, 0, 15), { taskId: 't3', taskTitle: 'Late night' }), // 15 min on the 30th
    session('other', at(28, 9), at(28, 10)), // another day
  ];
  const tasks = [
    task('t1', { title: 'Write report (renamed)' }),
    task('t2', { title: 'Gym', status: 'completed', completedAt: at(30, 11, 31) }),
    task('t4', { status: 'completed', completedAt: at(29, 18) }), // done yesterday
  ];

  it('adds up focused time, Official vs Personal, only for that day', () => {
    const summary = daySummary(sessions, tasks, [], [], '2026-11-30');
    expect(summary.totalMs).toBe(125 * 60_000);
    expect(summary.officialMs).toBe(95 * 60_000);
    expect(summary.personalMs).toBe(30 * 60_000);
  });

  it('lists time per task (sub-tasks count for their task), most time first', () => {
    const { perTask } = daySummary(sessions, tasks, [], [], '2026-11-30');
    expect(perTask.map((t) => [t.title, t.ms / 60_000])).toEqual([
      ['Write report (renamed)', 80], // current name of a task that still exists
      ['Gym', 30],
      ['Late night', 15], // task no longer exists: name saved with the session
    ]);
  });

  it('counts tasks completed that day', () => {
    expect(daySummary(sessions, tasks, [], [], '2026-11-30').tasksCompleted).toBe(1);
    expect(daySummary(sessions, tasks, [], [], '2026-11-29').tasksCompleted).toBe(1);
  });

  it('counts habits ticked that day, out of habits that existed then', () => {
    const habits = [habit('water', 20), habit('read', 20), habit('new', 30)];
    const logs: HabitLog[] = [
      { habitId: 'water', date: '2026-11-29', tickedAt: 1 },
      { habitId: 'read', date: '2026-11-30', tickedAt: 1 },
    ];
    expect(daySummary([], [], habits, logs, '2026-11-29')).toMatchObject({
      habitsDone: 1,
      habitsTotal: 2, // "new" didn't exist yet on the 29th
    });
    expect(daySummary([], [], habits, logs, '2026-11-30')).toMatchObject({
      habitsDone: 1,
      habitsTotal: 3,
    });
  });

  it('is all zeros for a day with nothing', () => {
    expect(daySummary([], [], [], [], '2026-11-30')).toEqual({
      totalMs: 0,
      officialMs: 0,
      personalMs: 0,
      perTask: [],
      tasksCompleted: 0,
      habitsDone: 0,
      habitsTotal: 0,
    });
  });
});

describe('weeklyTotals', () => {
  it('gives Monday to Sunday with Official and Personal time per day', () => {
    const totals = weeklyTotals(
      [
        session('a', at(30, 9), at(30, 11)), // Mon 30 Nov: 2 h official
        session('b', at(30, 12), at(30, 12, 30), { category: 'personal' }), // + 30 min personal
        session('c', at(2, 23, 0, 11), at(3, 1, 0, 11)), // Wed 2 Dec 23:00 → Thu 01:00
        session('d', at(29, 9), at(29, 10)), // Sun 29 Nov: previous week
      ],
      '2026-11-30',
    );
    expect(totals.map((t) => t.day)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(totals.map((t) => t.totalMs / 60_000)).toEqual([150, 0, 60, 60, 0, 0, 0]);
    expect(totals[0]).toMatchObject({ officialMs: 120 * 60_000, personalMs: 30 * 60_000 });
  });
});

describe('formatting', () => {
  it('chartMaxHours rounds the tallest bar up to whole hours (at least 1)', () => {
    const day = (h: number) => ({ day: 'x', officialMs: 0, personalMs: 0, totalMs: h * 3_600_000 });
    expect(chartMaxHours([day(0)])).toBe(1);
    expect(chartMaxHours([day(0.5), day(2.3)])).toBe(3);
    expect(chartMaxHours([day(4)])).toBe(4);
  });

  it('formatHours shows one decimal', () => {
    expect(formatHours(0)).toBe('0 h');
    expect(formatHours(90 * 60_000)).toBe('1.5 h');
    expect(formatHours(140 * 60_000)).toBe('2.3 h');
  });

  it('formatHourMark writes 12-hour times', () => {
    expect([0, 6, 12, 13, 24].map(formatHourMark)).toEqual([
      '12 AM',
      '6 AM',
      '12 PM',
      '1 PM',
      '12 AM',
    ]);
  });
});

describe('dayLabel', () => {
  it('says Today, Yesterday, or the full date', () => {
    expect(dayLabel('2026-11-30', '2026-11-30')).toBe('Today');
    expect(dayLabel('2026-11-29', '2026-11-30')).toBe('Yesterday');
    expect(dayLabel('2026-11-27', '2026-11-30')).toBe('Friday, 27 November');
  });
});
