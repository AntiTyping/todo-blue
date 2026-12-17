import { useState } from 'react';
import AddTodoForm from './components/AddTodoForm';
import TodoList from './components/TodoList';
import { addTodo } from './todos';
import type { Todo } from './types';

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);

  const handleAdd = (title: string) => {
    setTodos((prev) => addTodo(prev, title));
  };

  return (
    <main>
      <h1>Todos</h1>
      <AddTodoForm onAdd={handleAdd} />
      <TodoList todos={todos} />
    </main>
  );
}
