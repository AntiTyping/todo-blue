import { useRef, useState } from 'react';
import AddTodoForm from './components/AddTodoForm';
import TodoList from './components/TodoList';
import { addTag } from './tags';
import { makeTodo } from './store';
import type { Todo } from './types';

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const nextId = useRef(1);

  function addTodo(text: string) {
    const id = nextId.current++;
    setTodos((prev) => [...prev, makeTodo({ id, text })]);
  }

  function toggleTodo(id: number) {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }

  function addTagToTodo(id: number, raw: string) {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, tags: addTag(t.tags, raw) } : t)));
  }

  function removeTagFromTodo(id: number, tag: string) {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, tags: t.tags.filter((x) => x !== tag) } : t)),
    );
  }

  return (
    <main className="app">
      <div className="app__card">
        <header className="app__header">
          <h1 className="app__title">todo-blue</h1>
          <p className="app__tagline">Keep track of what needs doing.</p>
        </header>
        <AddTodoForm onAdd={addTodo} />
        <TodoList
          todos={todos}
          onToggle={toggleTodo}
          onAddTag={addTagToTodo}
          onRemoveTag={removeTagFromTodo}
        />
      </div>
    </main>
  );
}
