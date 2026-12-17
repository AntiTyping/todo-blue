import { useState, type FormEvent } from 'react';
import type { ChecklistItem } from '../types';

interface ChecklistEditorProps {
  todoText: string;
  items: ChecklistItem[];
  onAdd: (text: string) => void;
  onToggle: (itemId: number) => void;
  onRemove: (itemId: number) => void;
}

export default function ChecklistEditor({
  todoText,
  items,
  onAdd,
  onToggle,
  onRemove,
}: ChecklistEditorProps) {
  const [value, setValue] = useState('');

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = value.trim();
    if (!text) return;
    onAdd(text);
    setValue('');
  }

  return (
    <div className="checklist">
      {items.length > 0 && (
        <ul className="checklist__list" aria-label={`Checklist for ${todoText}`}>
          {items.map((item) => (
            <li
              key={item.id}
              className={`checklist__item${item.completed ? ' checklist__item--completed' : ''}`}
            >
              <label className="checklist__label">
                <input
                  type="checkbox"
                  className="checkbox checkbox--small"
                  checked={item.completed}
                  onChange={() => onToggle(item.id)}
                />
                <span className="checklist__text">{item.text}</span>
              </label>
              <button
                type="button"
                className="icon-button checklist__remove"
                aria-label={`Remove ${item.text} from checklist`}
                onClick={() => onRemove(item.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="checklist__form" onSubmit={handleSubmit}>
        <input
          className="field field--small checklist__input"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Add checklist item"
          aria-label={`Add checklist item to ${todoText}`}
        />
        <button
          className="button button--small"
          type="submit"
          aria-label={`Add checklist item to ${todoText}`}
        >
          Add item
        </button>
      </form>
    </div>
  );
}
