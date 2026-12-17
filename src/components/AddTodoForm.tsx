import { useState, type FormEvent } from 'react';

interface AddTodoFormProps {
  onAdd: (text: string) => void;
  placeholder?: string;
}

export default function AddTodoForm({
  onAdd,
  placeholder = 'What needs to be done?',
}: AddTodoFormProps) {
  const [value, setValue] = useState('');

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setValue('');
  }

  return (
    <form className="todo-form" aria-label="Add todo" onSubmit={handleSubmit}>
      <label className="todo-form__label" htmlFor="new-todo">
        New todo
      </label>
      <div className="todo-form__row">
        <input
          id="new-todo"
          className="todo-form__input"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
        />
        <button className="button button--primary" type="submit">
          Add
        </button>
      </div>
    </form>
  );
}
