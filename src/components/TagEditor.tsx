import { useState, type FormEvent } from 'react';
import { MAX_TAG_LENGTH } from '../tags';

interface TagEditorProps {
  todoText: string;
  tags: string[];
  onAdd: (raw: string) => void;
  onRemove: (tag: string) => void;
}

export default function TagEditor({ todoText, tags, onAdd, onRemove }: TagEditorProps) {
  const [value, setValue] = useState('');

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!value.trim()) return;
    onAdd(value);
    setValue('');
  }

  return (
    <div className="todo-list__tags">
      {tags.length > 0 && (
        <ul className="tag-list" aria-label={`Tags for ${todoText}`}>
          {tags.map((tag) => (
            <li key={tag} className="tag">
              <span className="tag__text">{tag}</span>
              <button
                type="button"
                className="tag__remove"
                aria-label={`Remove tag ${tag} from ${todoText}`}
                onClick={() => onRemove(tag)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="tag-form" onSubmit={handleSubmit}>
        <input
          className="tag-form__input"
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Add tag"
          aria-label={`Add tag to ${todoText}`}
          maxLength={MAX_TAG_LENGTH + 1}
        />
        <button className="button button--small" type="submit" aria-label={`Add tag to ${todoText}`}>
          Add tag
        </button>
      </form>
    </div>
  );
}
