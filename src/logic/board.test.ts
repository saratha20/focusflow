import { describe, expect, it } from 'vitest';
import type { SubTask, Task } from '../types';
import {
  applyBoardOrder,
  buildBoard,
  cardStatus,
  columnOfDropId,
  finishDrop,
  moveInArrangement,
  moveToDropId,
} from './board';

const sub = (overrides: Partial<SubTask> = {}): SubTask => ({
  id: 's',
  title: 'Sub',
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
  plannedDate: '2026-11-29',
  originalPlannedDate: '2026-11-29',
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

const ids = (cards: { task: Task }[]) => cards.map((c) => c.task.id);

describe('buildBoard', () => {
  it("puts today's active tasks in their column, sorted by position", () => {
    const board = buildBoard(
      [
        task('o2', { order: 2 }),
        task('p1', { category: 'personal', order: 1 }),
        task('o1', { order: 1 }),
        task('later', { plannedDate: '2026-12-01' }),
        task('none', { plannedDate: null }),
        task('done', { status: 'completed' }),
      ],
      '2026-11-29',
    );
    expect(ids(board.official)).toEqual(['o1', 'o2']);
    expect(ids(board.personal)).toEqual(['p1']);
  });

  it('uses creation time when two cards have the same position', () => {
    const board = buildBoard(
      [task('b', { createdAt: 2 }), task('a', { createdAt: 1 })],
      '2026-11-29',
    );
    expect(ids(board.official)).toEqual(['a', 'b']);
  });

  it('shows a card on the day one of its unfinished sub-tasks is planned', () => {
    const t = task('report', {
      plannedDate: '2026-12-02',
      subTasks: [
        sub({ id: 'today', title: 'Collect data', plannedDate: '2026-11-29' }),
        sub({ id: 'doneToday', plannedDate: '2026-11-29', done: true }),
        sub({ id: 'other', plannedDate: '2026-11-30' }),
      ],
    });
    const board = buildBoard([t], '2026-11-29');
    expect(ids(board.official)).toEqual(['report']);
    expect(board.official[0]!.subTasksForDay.map((s) => s.id)).toEqual(['today']);
    expect(buildBoard([t], '2026-12-02').official[0]!.subTasksForDay).toEqual([]);
  });
});

describe('cardStatus', () => {
  it('shows the deadline, sub-task progress and no badges for a normal task', () => {
    const t = task('t', {
      deadline: '2026-11-30',
      subTasks: [sub({ done: true }), sub(), sub()],
    });
    expect(cardStatus(t, '2026-11-29')).toEqual({
      dueLabel: 'Due 30 Nov',
      overdue: false,
      rolledLabel: null,
      subDone: 1,
      subTotal: 3,
    });
  });

  it('says "Due today" on the deadline day (not overdue yet)', () => {
    const status = cardStatus(task('t', { deadline: '2026-11-29' }), '2026-11-29');
    expect(status.dueLabel).toBe('Due today');
    expect(status.overdue).toBe(false);
  });

  it('marks tasks past their deadline as overdue', () => {
    expect(cardStatus(task('t', { deadline: '2026-11-28' }), '2026-11-29').overdue).toBe(true);
  });

  it('labels rolled-over tasks', () => {
    expect(cardStatus(task('t', { rolloverCount: 1 }), '2026-11-29').rolledLabel).toBe(
      'From yesterday',
    );
    expect(cardStatus(task('t', { rolloverCount: 3 }), '2026-11-29').rolledLabel).toBe(
      'Rolled over 3×',
    );
  });

  it('has no due label without a deadline', () => {
    expect(cardStatus(task('t'), '2026-11-29').dueLabel).toBeNull();
  });
});

describe('moveInArrangement', () => {
  const start = { personal: ['p1', 'p2'], official: ['o1', 'o2', 'o3'] };

  it('reorders inside a column', () => {
    expect(moveInArrangement(start, 'o3', 'official', 0)).toEqual({
      personal: ['p1', 'p2'],
      official: ['o3', 'o1', 'o2'],
    });
  });

  it('moves a card to the other column', () => {
    expect(moveInArrangement(start, 'o1', 'personal', 1)).toEqual({
      personal: ['p1', 'o1', 'p2'],
      official: ['o2', 'o3'],
    });
  });

  it('keeps the index inside the list', () => {
    expect(moveInArrangement(start, 'p1', 'official', 99).official).toEqual([
      'o1',
      'o2',
      'o3',
      'p1',
    ]);
  });
});

describe('applyBoardOrder', () => {
  it('saves new positions and categories, and returns only changed tasks', () => {
    const tasks = [
      task('p1', { category: 'personal', order: 0 }),
      task('o1', { order: 0 }),
      task('o2', { order: 1 }),
    ];
    const changed = applyBoardOrder(tasks, { personal: ['o2', 'p1'], official: ['o1'] });
    expect(changed.map((t) => [t.id, t.category, t.order])).toEqual([
      ['o2', 'personal', 0],
      ['p1', 'personal', 1],
    ]);
  });

  it('returns nothing when nothing moved', () => {
    const tasks = [task('o1', { order: 0 }), task('o2', { order: 1 })];
    expect(applyBoardOrder(tasks, { personal: [], official: ['o1', 'o2'] })).toEqual([]);
  });
});

describe('priority order', () => {
  it('shows High first, then Medium, then Low; position decides inside a priority', () => {
    const board = buildBoard(
      [
        task('low', { priority: 'low', order: 0 }),
        task('med2', { priority: 'medium', order: 3 }),
        task('high', { priority: 'high', order: 9 }),
        task('med1', { priority: 'medium', order: 1 }),
      ],
      '2026-11-29',
    );
    expect(ids(board.official)).toEqual(['high', 'med1', 'med2', 'low']);
  });

  it('drag-and-drop reorders within the same priority', () => {
    const tasks = [
      task('h', { priority: 'high', order: 0 }),
      task('m1', { priority: 'medium', order: 1 }),
      task('m2', { priority: 'medium', order: 2 }),
    ];
    const changed = applyBoardOrder(tasks, { personal: [], official: ['h', 'm2', 'm1'] });
    expect(changed.map((t) => [t.id, t.order])).toEqual([
      ['m2', 1],
      ['m1', 2],
    ]);
  });

  it('a card dropped among another priority snaps back into its own group', () => {
    const tasks = [
      task('h1', { priority: 'high', order: 0 }),
      task('h2', { priority: 'high', order: 1 }),
      task('m', { priority: 'medium', order: 2 }),
    ];
    // Medium card dropped at the top, above the High cards:
    const changed = applyBoardOrder(tasks, { personal: [], official: ['m', 'h1', 'h2'] });
    expect(changed).toEqual([]); // nothing moves: High cards stay first
  });

  it('a card dropped on the other list goes into its own priority group there', () => {
    const tasks = [
      task('p-high', { category: 'personal', priority: 'high', order: 0 }),
      task('p-low', { category: 'personal', priority: 'low', order: 1 }),
      task('o-med', { priority: 'medium', order: 0 }),
    ];
    const changed = applyBoardOrder(tasks, {
      personal: ['p-high', 'p-low', 'o-med'], // dropped on the strip = added at the end
      official: [],
    });
    expect(changed.map((t) => [t.id, t.category, t.order])).toEqual([
      ['o-med', 'personal', 1],
      ['p-low', 'personal', 2],
    ]);
  });
});

describe('finishDrop (dropping a dragged card)', () => {
  const board = { official: ['a', 'b', 'c'], personal: ['x', 'y'] };

  it('dropped on the Personal button of the switch: moves to the end of Personal', () => {
    expect(finishDrop(board, 'b', moveToDropId('personal'))).toEqual({
      official: ['a', 'c'],
      personal: ['x', 'y', 'b'],
    });
  });

  it('dropped on the Official button: moves a Personal card to the end of Official', () => {
    expect(finishDrop(board, 'x', 'move-to-official')).toEqual({
      official: ['a', 'b', 'c', 'x'],
      personal: ['y'],
    });
  });

  it('dropped on another card: takes that card’s place in the same list', () => {
    expect(finishDrop(board, 'c', 'a')).toEqual({
      official: ['c', 'a', 'b'],
      personal: ['x', 'y'],
    });
  });

  it('dropped on the empty part of the list, or nowhere: nothing changes', () => {
    expect(finishDrop(board, 'a', 'official')).toBe(board);
    expect(finishDrop(board, 'a', null)).toBe(board);
  });

  it('knows which list a drop id belongs to', () => {
    expect(columnOfDropId('y', board)).toBe('personal');
    expect(columnOfDropId('official', board)).toBe('official');
    expect(columnOfDropId('move-to-personal', board)).toBeNull();
  });
});
