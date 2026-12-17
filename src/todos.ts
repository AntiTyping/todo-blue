import type { Todo } from './types';

/**
 * Returns a new list with a todo for `title` appended to the end.
 * The title is trimmed; blank titles are ignored and the same array is returned.
 */
export function addTodo(todos: Todo[], title: string): Todo[] {
  const trimmed = title.trim();
  if (trimmed === '') {
    return todos;
  }
  return [...todos, { id: crypto.randomUUID(), title: trimmed, completed: false }];
}
