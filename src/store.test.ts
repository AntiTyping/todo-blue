import {
  emptyState,
  loadState,
  makeTodo,
  reducer,
  saveState,
  STORAGE_KEY,
  type Action,
} from './store';
import type { AppState } from './types';

const T = '2026-12-16';

function run(...actions: Action[]): AppState {
  return actions.reduce(reducer, emptyState());
}

describe('reducer: to-dos', () => {
  it('adds a to-do with defaults, an incrementing id and creation date', () => {
    const s = run(
      { type: 'addTodo', text: ' Buy milk ', today: T },
      { type: 'addTodo', text: 'Walk', today: T },
    );
    expect(s.todos[0]).toEqual(makeTodo({ id: 1, text: 'Buy milk', createdAt: T }));
    expect(s.todos[1].id).toBe(2);
    expect(s.nextTodoId).toBe(3);
  });

  it('ignores blank text', () => {
    expect(run({ type: 'addTodo', text: '   ', today: T }).todos).toEqual([]);
  });

  it('applies initial fields, dropping evening without a date', () => {
    const s = run(
      { type: 'addTodo', text: 'A', today: T, fields: { when: T, evening: true, tags: ['x'] } },
      { type: 'addTodo', text: 'B', today: T, fields: { when: 'someday', evening: true } },
    );
    expect(s.todos[0]).toMatchObject({ when: T, evening: true, tags: ['x'] });
    expect(s.todos[1]).toMatchObject({ when: 'someday', evening: false });
  });

  it('updates fields, keeping the old title when the new one is blank', () => {
    let s = run({ type: 'addTodo', text: 'A', today: T });
    s = reducer(s, { type: 'updateTodo', id: 1, changes: { text: ' B ', notes: 'n', deadline: T } });
    expect(s.todos[0]).toMatchObject({ text: 'B', notes: 'n', deadline: T });
    s = reducer(s, { type: 'updateTodo', id: 1, changes: { text: '  ' } });
    expect(s.todos[0].text).toBe('B');
  });

  it('clears evening when when is cleared', () => {
    let s = run({ type: 'addTodo', text: 'A', today: T, fields: { when: T, evening: true } });
    s = reducer(s, { type: 'updateTodo', id: 1, changes: { when: null } });
    expect(s.todos[0]).toMatchObject({ when: null, evening: false });
  });

  it('toggle sets and clears completedAt', () => {
    let s = run({ type: 'addTodo', text: 'A', today: '2026-12-01' });
    s = reducer(s, { type: 'toggleTodo', id: 1, today: T });
    expect(s.todos[0]).toMatchObject({ completed: true, completedAt: T });
    s = reducer(s, { type: 'toggleTodo', id: 1, today: T });
    expect(s.todos[0]).toMatchObject({ completed: false, completedAt: null });
  });

  it('deletes a to-do', () => {
    const s = run(
      { type: 'addTodo', text: 'A', today: T },
      { type: 'addTodo', text: 'B', today: T },
      { type: 'deleteTodo', id: 1 },
    );
    expect(s.todos.map((t) => t.text)).toEqual(['B']);
  });

  it('adds normalised, de-duplicated tags and removes them', () => {
    let s = run(
      { type: 'addTodo', text: 'A', today: T },
      { type: 'addTag', id: 1, raw: '#Work' },
      { type: 'addTag', id: 1, raw: 'WORK' },
      { type: 'addTag', id: 1, raw: 'home' },
    );
    expect(s.todos[0].tags).toEqual(['work', 'home']);
    s = reducer(s, { type: 'removeTag', id: 1, tag: 'work' });
    expect(s.todos[0].tags).toEqual(['home']);
  });
});

describe('reducer: checklist', () => {
  it('adds, toggles and removes items with unique ids', () => {
    let s = run(
      { type: 'addTodo', text: 'A', today: T },
      { type: 'addTodo', text: 'B', today: T },
      { type: 'addChecklistItem', id: 1, text: 'one' },
      { type: 'addChecklistItem', id: 2, text: 'two' },
      { type: 'addChecklistItem', id: 1, text: '   ' },
    );
    expect(s.todos[0].checklist).toEqual([{ id: 1, text: 'one', completed: false }]);
    expect(s.todos[1].checklist).toEqual([{ id: 2, text: 'two', completed: false }]);

    s = reducer(s, { type: 'toggleChecklistItem', id: 1, itemId: 1 });
    expect(s.todos[0].checklist[0].completed).toBe(true);

    s = reducer(s, { type: 'removeChecklistItem', id: 1, itemId: 1 });
    expect(s.todos[0].checklist).toEqual([]);
  });
});

describe('reducer: projects and areas', () => {
  it('adds and updates projects', () => {
    let s = run({ type: 'addArea', title: 'Work' }, { type: 'addProject', title: ' Launch ' });
    expect(s.projects).toEqual([{ id: 1, title: 'Launch', notes: '', areaId: null }]);
    s = reducer(s, { type: 'updateProject', id: 1, changes: { notes: 'Go', areaId: 1 } });
    s = reducer(s, { type: 'updateProject', id: 1, changes: { title: '' } });
    expect(s.projects[0]).toEqual({ id: 1, title: 'Launch', notes: 'Go', areaId: 1 });
  });

  it('deleting a project moves its to-dos to the Inbox', () => {
    const s = run(
      { type: 'addProject', title: 'P' },
      { type: 'addTodo', text: 'A', today: T, fields: { projectId: 1 } },
      { type: 'deleteProject', id: 1 },
    );
    expect(s.projects).toEqual([]);
    expect(s.todos[0].projectId).toBeNull();
  });

  it('deleting an area keeps its projects', () => {
    const s = run(
      { type: 'addArea', title: 'Home' },
      { type: 'addProject', title: 'P', areaId: 1 },
      { type: 'deleteArea', id: 1 },
    );
    expect(s.areas).toEqual([]);
    expect(s.projects[0].areaId).toBeNull();
  });

  it('ignores blank names', () => {
    const s = run({ type: 'addArea', title: ' ' }, { type: 'addProject', title: '' });
    expect(s.areas).toEqual([]);
    expect(s.projects).toEqual([]);
  });
});

describe('persistence', () => {
  it('round-trips through localStorage', () => {
    const s = run(
      { type: 'addArea', title: 'Home' },
      { type: 'addProject', title: 'P', areaId: 1 },
      { type: 'addTodo', text: 'A', today: T, fields: { projectId: 1, when: T, evening: true } },
      { type: 'addChecklistItem', id: 1, text: 'x' },
      { type: 'toggleTodo', id: 1, today: T },
    );
    saveState(s);
    expect(loadState()).toEqual(s);
  });

  it('returns an empty state when nothing is stored', () => {
    expect(loadState()).toEqual(emptyState());
  });

  it('falls back to an empty state for corrupt JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadState()).toEqual(emptyState());
  });

  it('falls back to an empty state for an unknown version', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyState(), version: 2 }));
    expect(loadState()).toEqual(emptyState());
  });

  it('drops malformed records and repairs dangling references', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        todos: [
          { id: 4, text: 'ok', projectId: 99, when: 'bogus', evening: true, tags: ['a', 3] },
          { id: 'x', text: 'bad id' },
          null,
        ],
        projects: [{ id: 2, title: 'P', areaId: 42 }],
        areas: 'nope',
      }),
    );
    const s = loadState();
    expect(s.todos).toEqual([makeTodo({ id: 4, text: 'ok', tags: ['a'] })]);
    expect(s.projects).toEqual([{ id: 2, title: 'P', notes: '', areaId: null }]);
    expect(s.areas).toEqual([]);
  });

  it('keeps ids unique after a reload even if counters are missing', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, todos: [{ id: 5, text: 'A' }], projects: [], areas: [] }),
    );
    const s = reducer(loadState(), { type: 'addTodo', text: 'B', today: T });
    expect(s.todos.map((t) => t.id)).toEqual([5, 6]);
  });

  it('ignores storage errors when saving', () => {
    const broken = {
      setItem() {
        throw new Error('quota');
      },
    } as unknown as Storage;
    expect(() => saveState(emptyState(), broken)).not.toThrow();
  });
});
