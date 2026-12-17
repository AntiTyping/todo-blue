import type { Todo } from '../types';
import TagEditor from './TagEditor';

interface TodoListProps {
  todos: Todo[];
  onToggle: (id: number) => void;
  onAddTag: (id: number, raw: string) => void;
  onRemoveTag: (id: number, tag: string) => void;
}

export default function TodoList({ todos, onToggle, onAddTag, onRemoveTag }: TodoListProps) {
  if (todos.length === 0) {
    return <p className="todo-list__empty">No todos yet.</p>;
  }

  return (
    <ul className="todo-list" aria-label="Todos">
      {todos.map((todo) => (
        <li
          key={todo.id}
          className={`todo-list__item${todo.completed ? ' todo-list__item--completed' : ''}`}
        >
          <label className="todo-list__label">
            <input
              type="checkbox"
              className="todo-list__checkbox"
              checked={todo.completed}
              onChange={() => onToggle(todo.id)}
            />
            <span className="todo-list__text">{todo.text}</span>
          </label>
          <TagEditor
            todoText={todo.text}
            tags={todo.tags}
            onAdd={(raw) => onAddTag(todo.id, raw)}
            onRemove={(tag) => onRemoveTag(todo.id, tag)}
          />
        </li>
      ))}
    </ul>
  );
}
