import { addTodo } from './todos';
import type { Todo } from './types';

describe('addTodo', () => {
  it('adds a new incomplete todo with an id', () => {
    const result = addTodo([], 'Buy milk');

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ title: 'Buy milk', completed: false });
    expect(typeof result[0].id).toBe('string');
    expect(result[0].id).not.toBe('');
  });

  it('trims the title', () => {
    expect(addTodo([], '  Buy milk  ')[0].title).toBe('Buy milk');
  });

  it.each(['', '   '])('ignores blank title %j and returns the same array', (title) => {
    const todos: Todo[] = [];
    expect(addTodo(todos, title)).toBe(todos);
  });

  it('appends to the end without mutating the input', () => {
    const existing: Todo[] = [{ id: '1', title: 'First', completed: false }];

    const result = addTodo(existing, 'Second');

    expect(existing).toHaveLength(1);
    expect(result).not.toBe(existing);
    expect(result.map((t) => t.title)).toEqual(['First', 'Second']);
    expect(result[0]).toBe(existing[0]);
  });

  it('gives each todo a distinct id', () => {
    const result = addTodo(addTodo([], 'A'), 'B');
    expect(result[0].id).not.toBe(result[1].id);
  });
});
