import { useRef, useState, type FormEvent } from 'react';

type Props = {
  onAdd: (title: string) => void;
};

export default function AddTodoForm({ onAdd }: Props) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value.trim() === '') {
      inputRef.current?.focus();
      return;
    }
    onAdd(value);
    setValue('');
    inputRef.current?.focus();
  }

  return (
    <form aria-label="Add todo" onSubmit={handleSubmit}>
      <input
        ref={inputRef}
        aria-label="New todo"
        placeholder="What needs to be done?"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit">Add</button>
    </form>
  );
}
