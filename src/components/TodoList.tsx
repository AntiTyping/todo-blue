import type { Todo } from '../types';

interface TodoListProps {
  todos: Todo[];
}

export default function TodoList({ todos }: TodoListProps) {
  if (todos.length === 0) {
    return <p className="todo-list__empty">No todos yet.</p>;
  }

  return (
    <ul className="todo-list" aria-label="Todos">
      {todos.map((todo) => (
        <li key={todo.id} className="todo-list__item">{todo.text}</li>
      ))}
    </ul>
  );
}
