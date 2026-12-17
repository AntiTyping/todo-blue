import type { Todo } from '../types';

type Props = {
  todos: Todo[];
};

export default function TodoList({ todos }: Props) {
  if (todos.length === 0) {
    return <p>No todos yet</p>;
  }

  return (
    <ul aria-label="Todo list">
      {todos.map((todo) => (
        <li key={todo.id}>{todo.title}</li>
      ))}
    </ul>
  );
}
