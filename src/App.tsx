import { useRef, useState } from 'react';
import AddTodoForm from './components/AddTodoForm';
import TodoList from './components/TodoList';
import type { Todo } from './types';

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const nextId = useRef(1);

  function addTodo(text: string) {
    const id = nextId.current++;
    setTodos((prev) => [...prev, { id, text, completed: false, tags: [] }]);
  }

  function toggleTodo(id: number) {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  }

  return (
    <main className="app">
      <div className="app__card">
        <header className="app__header">
          <h1 className="app__title">todo-blue</h1>
          <p className="app__tagline">Keep track of what needs doing.</p>
        </header>
        <AddTodoForm onAdd={addTodo} />
        <TodoList todos={todos} onToggle={toggleTodo} />
      </div>
    </main>
  );
}
