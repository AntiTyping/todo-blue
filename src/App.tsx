import { useRef, useState } from 'react';
import AddTodoForm from './components/AddTodoForm';
import TodoList from './components/TodoList';
import type { Todo } from './types';

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const nextId = useRef(1);

  function addTodo(text: string) {
    const id = nextId.current++;
    setTodos((prev) => [...prev, { id, text, completed: false }]);
  }

  return (
    <main>
      <h1>todo-blue</h1>
      <AddTodoForm onAdd={addTodo} />
      <TodoList todos={todos} />
    </main>
  );
}
