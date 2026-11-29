import { describe, expect, it } from 'vitest';
import type { Task } from '../types';
import { CARD_PALETTE } from './colors';
import {
  allSubTasksDone,
  applyTaskEdits,
  completeTask,
  createTask,
  deleteConfirmMessage,
  groupPoolTasks,
  poolCount,
  restoreTask,
  sameTaskEdits,
  scheduleTask,
  setSubTaskDone,
  toTaskEdits,
  validateSubTaskDates,
  validateTaskDates,
  validateTaskEdits,
  type TaskDraft,
} from './tasks';

let counter = 0;
const ids = () => `id-${++counter}`;

const draft = (overrides: Partial<TaskDraft> = {}): TaskDraft => ({
  title: '  Prepare client report ',
  plannedDate: '2026-11-29',
  deadline: '2026-11-30',
  category: 'official',
  priority: 'medium',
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

describe('editing a task', () => {
  const withSubs = () =>
    make({
      plannedDate: '2026-11-29',
      deadline: '2026-12-02',
      subTasks: [
        { title: 'Collect data', plannedDate: null, deadline: null },
        { title: 'Build charts', plannedDate: null, deadline: null },
      ],
    });

  it('round-trips: unchanged edits give back the same task', () => {
    const task = withSubs();
    expect(applyTaskEdits(task, toTaskEdits(task), { existing: [task] })).toEqual(task);
  });

  it('changes name and dates, but keeps the first planned date', () => {
    const task = withSubs();
    const edited = applyTaskEdits(
      task,
      { ...toTaskEdits(task), title: '  New name ', plannedDate: '2026-12-01' },
      { existing: [task] },
    );
    expect(edited.title).toBe('New name');
    expect(edited.plannedDate).toBe('2026-12-01');
    expect(edited.originalPlannedDate).toBe('2026-11-29');
  });

  it('fills in the first planned date if the task had none', () => {
    const task = make({ plannedDate: null, deadline: null });
    const edited = applyTaskEdits(
      task,
      { ...toTaskEdits(task), plannedDate: '2026-12-03' },
      { existing: [task] },
    );
    expect(edited.originalPlannedDate).toBe('2026-12-03');
  });

  it('keeps existing sub-tasks (id and done state), adds new ones, removes and reorders', () => {
    const task = withSubs();
    task.subTasks[0]!.done = true;
    const [collect, charts] = toTaskEdits(task).subTasks;
    const edited = applyTaskEdits(
      task,
      {
        ...toTaskEdits(task),
        subTasks: [{ title: 'Write summary', plannedDate: null, deadline: '2026-12-01' }, collect!],
      },
      { existing: [task], newId: () => 'new-sub' },
    );
    expect(edited.subTasks.map((s) => [s.id, s.title, s.done, s.order])).toEqual([
      ['new-sub', 'Write summary', false, 0],
      [collect!.id, 'Collect data', true, 1],
    ]);
    expect(edited.subTasks.find((s) => s.id === charts!.id)).toBeUndefined();
  });

  it('moves the card to the bottom of the other column when the category changes', () => {
    const p1 = make({ category: 'personal' });
    const p2 = make({ category: 'personal' }, [p1]);
    const official = make({ category: 'official' });
    const edited = applyTaskEdits(
      official,
      { ...toTaskEdits(official), category: 'personal' },
      { existing: [p1, p2, official] },
    );
    expect(edited.category).toBe('personal');
    expect(edited.order).toBe(p2.order + 1);
  });

  it('checks names and dates like the wizard', () => {
    const edits = toTaskEdits(withSubs());
    expect(validateTaskEdits(edits)).toBeNull();
    expect(validateTaskEdits({ ...edits, title: '  ' })).toMatch(/needs a name/);
    expect(validateTaskEdits({ ...edits, deadline: '2026-11-28' })).toMatch(/can't be before/);
    expect(
      validateTaskEdits({
        ...edits,
        subTasks: [{ title: 'Late', plannedDate: null, deadline: '2026-12-05' }],
      }),
    ).toMatch(/^Sub-task 1: .*after the main task/);
    expect(
      validateTaskEdits({ ...edits, subTasks: [{ title: '', plannedDate: null, deadline: null }] }),
    ).toMatch(/Sub-task 1 needs a name/);
  });
});

describe('deleteConfirmMessage', () => {
  it('names the task and counts its sub-tasks', () => {
    const sub = { title: 's', plannedDate: null, deadline: null };
    expect(
      deleteConfirmMessage(make({ title: 'Prepare Q4 client report', subTasks: [sub, sub] })),
    ).toBe("Delete 'Prepare Q4 client report' and its 2 sub-tasks? This can't be undone.");
    expect(deleteConfirmMessage(make({ title: 'Report', subTasks: [sub] }))).toBe(
      "Delete 'Report' and its 1 sub-task? This can't be undone.",
    );
    expect(deleteConfirmMessage(make({ title: 'Gym', subTasks: [] }))).toBe(
      "Delete 'Gym'? This can't be undone.",
    );
  });
});

describe('colour, notes and rollover badge in edits', () => {
  it('saves a new colour and trimmed notes', () => {
    const task = make();
    const edited = applyTaskEdits(
      task,
      { ...toTaskEdits(task), color: CARD_PALETTE[4]!, notes: '  Ask Sam for figures \n' },
      { existing: [task] },
    );
    expect(edited.color).toEqual(CARD_PALETTE[4]);
    expect(edited.notes).toBe('Ask Sam for figures');
  });

  it('clears the "rolled over" badge when the planned day is changed by hand', () => {
    const rolled = { ...make(), rolloverCount: 2 };
    const sameDay = applyTaskEdits(
      rolled,
      { ...toTaskEdits(rolled), title: 'x' },
      { existing: [] },
    );
    expect(sameDay.rolloverCount).toBe(2);
    const moved = applyTaskEdits(
      rolled,
      { ...toTaskEdits(rolled), plannedDate: '2026-12-04' },
      { existing: [] },
    );
    expect(moved.rolloverCount).toBe(0);
  });
});

describe('setSubTaskDone', () => {
  it('ticks and unticks one sub-task, recording when', () => {
    const task = make({ subTasks: [{ title: 'A', plannedDate: null, deadline: null }] });
    const id = task.subTasks[0]!.id;
    const ticked = setSubTaskDone(task, id, true, 5000);
    expect(ticked.subTasks[0]).toMatchObject({ done: true, completedAt: 5000 });
    expect(task.subTasks[0]!.done).toBe(false); // original unchanged
    expect(setSubTaskDone(ticked, id, false, 6000).subTasks[0]).toMatchObject({
      done: false,
      completedAt: null,
    });
  });
});

describe('validateTaskEdits only checks dates that were changed', () => {
  // A task due 29 Nov that rolled over to 1 Dec: planned day is now after the last day (overdue).
  const overdue = () => ({
    ...make({ plannedDate: '2026-12-01', deadline: '2026-11-29' }),
    subTasks: [
      {
        id: 'sub',
        title: 'Rolled sub-task',
        plannedDate: '2026-12-01', // rolled past the main task's last day
        deadline: null,
        done: false,
        completedAt: null,
        order: 0,
      },
    ],
  });

  it('lets an overdue task save when only notes or colour change', () => {
    const before = toTaskEdits(overdue());
    expect(validateTaskEdits({ ...before, notes: 'Call them first' }, before)).toBeNull();
    expect(validateTaskEdits({ ...before, color: CARD_PALETTE[5]! }, before)).toBeNull();
  });

  it('still checks the order when the planned day or last day is changed', () => {
    const before = toTaskEdits(overdue());
    expect(validateTaskEdits({ ...before, deadline: '2026-11-30' }, before)).toMatch(
      /can't be before the planned day/,
    );
    expect(validateTaskEdits({ ...before, plannedDate: '2026-12-02' }, before)).toMatch(
      /can't be before the planned day/,
    );
    // Fixing it properly is fine
    expect(validateTaskEdits({ ...before, deadline: '2026-12-05' }, before)).toBeNull();
  });

  it('checks a sub-task only when its own dates (or the main last day) change', () => {
    const before = toTaskEdits(overdue());
    const subs = before.subTasks;
    expect(
      validateTaskEdits({ ...before, subTasks: [{ ...subs[0]!, title: 'Renamed' }] }, before),
    ).toBeNull();
    expect(
      validateTaskEdits({ ...before, subTasks: [{ ...subs[0]!, deadline: '2026-12-04' }] }, before),
    ).toMatch(/^Sub-task 1:/);
  });

  it('checks everything when there is nothing to compare with (e.g. brand-new tasks)', () => {
    expect(validateTaskEdits(toTaskEdits(overdue()))).toMatch(/can't be before the planned day/);
  });
});

describe('priority', () => {
  it('is saved when the task is created, and can be changed in the popup', () => {
    const task = make({ priority: 'high' });
    expect(task.priority).toBe('high');
    expect(toTaskEdits(task).priority).toBe('high');
    const edited = applyTaskEdits(
      task,
      { ...toTaskEdits(task), priority: 'low' },
      { existing: [] },
    );
    expect(edited.priority).toBe('low');
  });
});

describe('completing and restoring', () => {
  it('completeTask marks the task done at the given moment', () => {
    const done = completeTask(make(), 5000);
    expect(done.status).toBe('completed');
    expect(done.completedAt).toBe(5000);
  });

  it('completed tasks leave the pool count', () => {
    expect(poolCount([make(), completeTask(make(), 5000)])).toBe(1);
  });

  it('restoreTask puts the task back on today, active, keeping ticked sub-tasks', () => {
    const task = make({ subTasks: [{ title: 'A', plannedDate: null, deadline: null }] });
    const ticked = setSubTaskDone(task, task.subTasks[0]!.id, true, 4000);
    const restored = restoreTask(completeTask(ticked, 5000), '2026-12-03');
    expect(restored.status).toBe('active');
    expect(restored.completedAt).toBeNull();
    expect(restored.plannedDate).toBe('2026-12-03');
    expect(restored.originalPlannedDate).toBe('2026-11-29'); // never changes
    expect(restored.subTasks[0]!.done).toBe(true);
  });

  it('restoreTask on the same day keeps the rolled-over badge; on another day clears it', () => {
    const rolled = { ...make(), rolloverCount: 2 };
    expect(restoreTask(completeTask(rolled, 1), '2026-11-29').rolloverCount).toBe(2);
    expect(restoreTask(completeTask(rolled, 1), '2026-12-01').rolloverCount).toBe(0);
  });

  it('allSubTasksDone is true only when there are sub-tasks and all are ticked', () => {
    expect(allSubTasksDone({ subTasks: [] })).toBe(false);
    const task = make({
      subTasks: [
        { title: 'A', plannedDate: null, deadline: null },
        { title: 'B', plannedDate: null, deadline: null },
      ],
    });
    const oneDone = setSubTaskDone(task, task.subTasks[0]!.id, true, 1);
    expect(allSubTasksDone(oneDone)).toBe(false);
    expect(allSubTasksDone(setSubTaskDone(oneDone, task.subTasks[1]!.id, true, 2))).toBe(true);
  });
});

describe('sameTaskEdits (spotting unsaved changes)', () => {
  const task = make({ subTasks: [{ title: 'A', plannedDate: null, deadline: null }] });
  const start = toTaskEdits(task);

  it('is true when nothing changed', () => {
    expect(sameTaskEdits(toTaskEdits(task), start)).toBe(true);
  });

  it('notices a changed name, notes, colour or date', () => {
    expect(sameTaskEdits({ ...start, title: 'New' }, start)).toBe(false);
    expect(sameTaskEdits({ ...start, notes: 'x' }, start)).toBe(false);
    expect(sameTaskEdits({ ...start, color: CARD_PALETTE[2]! }, start)).toBe(false);
    expect(sameTaskEdits({ ...start, deadline: '2026-12-05' }, start)).toBe(false);
  });

  it('notices sub-tasks that were added, renamed or moved', () => {
    const extra = { title: 'B', plannedDate: null, deadline: null };
    expect(sameTaskEdits({ ...start, subTasks: [...start.subTasks, extra] }, start)).toBe(false);
    const renamed = [{ ...start.subTasks[0]!, title: 'A2' }];
    expect(sameTaskEdits({ ...start, subTasks: renamed }, start)).toBe(false);
  });
});
