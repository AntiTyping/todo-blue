import {
  anytime,
  counts,
  filterByTag,
  inbox,
  isOverdue,
  logbook,
  logbookGroups,
  projectProgress,
  projectTodos,
  search,
  someday,
  tagsIn,
  todayList,
  upcoming,
} from './lists';
import { makeTodo } from './store';
import type { Todo } from './types';

const T = '2026-12-16';
const YESTERDAY = '2026-12-15';
const TOMORROW = '2026-12-17';

let nextId = 1;
function todo(partial: Partial<Todo> = {}): Todo {
  const id = nextId++;
  return makeTodo({ id, text: partial.text ?? `todo ${id}`, ...partial });
}

const ids = (todos: Todo[]) => todos.map((t) => t.id);

describe('inbox', () => {
  it('holds unscheduled to-dos without a project', () => {
    const a = todo();
    const b = todo({ projectId: 1 });
    const c = todo({ when: T });
    const d = todo({ when: 'someday' });
    expect(ids(inbox([a, b, c, d], T))).toEqual([a.id]);
  });

  it('keeps items completed today but drops ones completed earlier', () => {
    const doneToday = todo({ completed: true, completedAt: T });
    const doneYesterday = todo({ completed: true, completedAt: YESTERDAY });
    expect(ids(inbox([doneToday, doneYesterday], T))).toEqual([doneToday.id]);
  });
});

describe('todayList', () => {
  it('includes items scheduled today or earlier, not later or someday', () => {
    const past = todo({ when: YESTERDAY });
    const now = todo({ when: T });
    const later = todo({ when: TOMORROW });
    const sd = todo({ when: 'someday' });
    const none = todo();
    const { day, evening } = todayList([past, now, later, sd, none], T);
    expect(ids(day)).toEqual([past.id, now.id]);
    expect(evening).toEqual([]);
  });

  it('includes items whose deadline is today or overdue', () => {
    const dueToday = todo({ deadline: T });
    const overdue = todo({ deadline: YESTERDAY });
    const dueLater = todo({ deadline: TOMORROW });
    const somedayDue = todo({ when: 'someday', deadline: YESTERDAY });
    expect(ids(todayList([dueToday, overdue, dueLater, somedayDue], T).day)).toEqual([
      dueToday.id,
      overdue.id,
    ]);
  });

  it('splits evening items, but carried-over evening items count as day items', () => {
    const tonight = todo({ when: T, evening: true });
    const lastNight = todo({ when: YESTERDAY, evening: true });
    const { day, evening } = todayList([tonight, lastNight], T);
    expect(ids(evening)).toEqual([tonight.id]);
    expect(ids(day)).toEqual([lastNight.id]);
  });

  it('keeps items completed today only', () => {
    const a = todo({ when: T, completed: true, completedAt: T });
    const b = todo({ when: YESTERDAY, completed: true, completedAt: YESTERDAY });
    expect(ids(todayList([a, b], T).day)).toEqual([a.id]);
  });
});

describe('upcoming', () => {
  it('groups future-dated items by date, ascending', () => {
    const far = todo({ when: '2027-01-02' });
    const soon = todo({ when: TOMORROW });
    const soon2 = todo({ when: TOMORROW });
    const now = todo({ when: T });
    const groups = upcoming([far, soon, now, soon2], T);
    expect(groups.map((g) => g.date)).toEqual([TOMORROW, '2027-01-02']);
    expect(ids(groups[0].todos)).toEqual([soon.id, soon2.id]);
  });

  it('lists unscheduled items under a future deadline', () => {
    const due = todo({ deadline: '2026-12-20' });
    const scheduledEarlier = todo({ when: T, deadline: '2026-12-20' });
    const groups = upcoming([due, scheduledEarlier], T);
    expect(groups).toEqual([{ date: '2026-12-20', todos: [due] }]);
  });

  it('excludes completed and someday items', () => {
    const done = todo({ when: TOMORROW, completed: true, completedAt: T });
    const sd = todo({ when: 'someday', deadline: TOMORROW });
    expect(upcoming([done, sd], T)).toEqual([]);
  });
});

describe('anytime', () => {
  it('includes project items and items scheduled today or earlier', () => {
    const proj = todo({ projectId: 1 });
    const now = todo({ when: T });
    const past = todo({ when: YESTERDAY });
    const later = todo({ when: TOMORROW, projectId: 1 });
    const sd = todo({ when: 'someday', projectId: 1 });
    const loose = todo();
    expect(ids(anytime([proj, now, past, later, sd, loose], T))).toEqual([
      proj.id,
      now.id,
      past.id,
    ]);
  });

  it('keeps items completed today only', () => {
    const a = todo({ projectId: 1, completed: true, completedAt: T });
    const b = todo({ projectId: 1, completed: true, completedAt: YESTERDAY });
    expect(ids(anytime([a, b], T))).toEqual([a.id]);
  });
});

describe('someday', () => {
  it('holds open someday items', () => {
    const a = todo({ when: 'someday' });
    const b = todo({ when: 'someday', completed: true, completedAt: T });
    const c = todo();
    expect(ids(someday([a, b, c]))).toEqual([a.id]);
  });
});

describe('logbook', () => {
  it('holds completed items, most recent first', () => {
    const older = todo({ completed: true, completedAt: '2026-12-01' });
    const open = todo();
    const newer = todo({ completed: true, completedAt: T });
    expect(ids(logbook([older, open, newer]))).toEqual([newer.id, older.id]);
  });

  it('groups by completion date, descending', () => {
    const a = todo({ completed: true, completedAt: YESTERDAY });
    const b = todo({ completed: true, completedAt: T });
    const c = todo({ completed: true, completedAt: YESTERDAY });
    const groups = logbookGroups([a, b, c]);
    expect(groups.map((g) => g.date)).toEqual([T, YESTERDAY]);
    expect(groups[1].todos).toHaveLength(2);
  });
});

describe('projectTodos / projectProgress', () => {
  it('lists open items first, then items completed today', () => {
    const done = todo({ projectId: 7, completed: true, completedAt: T });
    const open = todo({ projectId: 7 });
    const logged = todo({ projectId: 7, completed: true, completedAt: YESTERDAY });
    const other = todo({ projectId: 8 });
    expect(ids(projectTodos([done, open, logged, other], 7, T))).toEqual([open.id, done.id]);
  });

  it('counts progress over all project items', () => {
    const items = [
      todo({ projectId: 7, completed: true, completedAt: YESTERDAY }),
      todo({ projectId: 7 }),
      todo({ projectId: 7 }),
      todo({ projectId: 8, completed: true, completedAt: T }),
    ];
    expect(projectProgress(items, 7)).toEqual({ done: 1, total: 3 });
    expect(projectProgress(items, 9)).toEqual({ done: 0, total: 0 });
  });
});

describe('counts', () => {
  it('counts open items per list', () => {
    const items = [
      todo(),
      todo({ completed: true, completedAt: T }),
      todo({ when: T }),
      todo({ when: T, evening: true }),
      todo({ deadline: YESTERDAY }),
      todo({ when: TOMORROW }),
      todo({ when: 'someday' }),
      todo({ projectId: 3 }),
      todo({ projectId: 3, completed: true, completedAt: T }),
    ];
    const c = counts(items, T);
    expect(c.inbox).toBe(2); // plain + overdue deadline item
    expect(c.today).toBe(3);
    expect(c.todayDue).toBe(1);
    expect(c.upcoming).toBe(1);
    expect(c.anytime).toBe(3);
    expect(c.someday).toBe(1);
    expect(c.projects).toEqual({ 3: 1 });
  });
});

describe('isOverdue', () => {
  it('is true only for open items with a past deadline', () => {
    expect(isOverdue(todo({ deadline: YESTERDAY }), T)).toBe(true);
    expect(isOverdue(todo({ deadline: T }), T)).toBe(false);
    expect(isOverdue(todo({ deadline: YESTERDAY, completed: true, completedAt: T }), T)).toBe(
      false,
    );
  });
});

describe('search', () => {
  const items = [
    todo({ text: 'Buy milk' }),
    todo({ text: 'Call mum', notes: 'Ask about the MILKMAN' }),
    todo({
      text: 'Pack',
      checklist: [{ id: 1, text: 'Toothbrush', completed: false }],
      completed: true,
      completedAt: YESTERDAY,
    }),
  ];

  it('matches title and notes case-insensitively', () => {
    expect(search(items, 'MiLk').map((t) => t.text)).toEqual(['Buy milk', 'Call mum']);
  });

  it('matches checklist items, including completed to-dos', () => {
    expect(search(items, 'tooth').map((t) => t.text)).toEqual(['Pack']);
  });

  it('returns nothing for a blank query', () => {
    expect(search(items, '   ')).toEqual([]);
  });
});

describe('filterByTag / tagsIn', () => {
  const a = todo({ tags: ['work', 'urgent'] });
  const b = todo({ tags: ['home'] });
  const c = todo({ tags: ['work'] });

  it('keeps only items with the tag', () => {
    expect(ids(filterByTag([a, b, c], 'work'))).toEqual([a.id, c.id]);
    expect(filterByTag([a, b, c], null)).toHaveLength(3);
  });

  it('lists distinct tags in first-seen order', () => {
    expect(tagsIn([a, b, c])).toEqual(['work', 'urgent', 'home']);
  });
});
