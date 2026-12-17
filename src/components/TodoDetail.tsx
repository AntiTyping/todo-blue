/*
 * Inline to-do editor, expanded under its row (Things-style).
 *
 * Accessible names include the to-do text ("Notes for Buy milk"). If two
 * to-dos share the same text their controls share names too; that is an
 * accepted limitation (only one detail is open at a time).
 */
import { useEffect, useState, type KeyboardEvent } from 'react';
import { isISODate } from '../dates';
import type { TodoChanges } from '../store';
import type { Area, Project, Todo } from '../types';
import ChecklistEditor from './ChecklistEditor';
import { ArchiveIcon, FlagIcon, MoonIcon, StarIcon } from './Icons';
import TagEditor from './TagEditor';

export interface TodoActions {
  onUpdate: (id: number, changes: TodoChanges) => void;
  onDelete: (id: number) => void;
  onAddTag: (id: number, raw: string) => void;
  onRemoveTag: (id: number, tag: string) => void;
  onAddChecklistItem: (id: number, text: string) => void;
  onToggleChecklistItem: (id: number, itemId: number) => void;
  onRemoveChecklistItem: (id: number, itemId: number) => void;
}

interface TodoDetailProps {
  todo: Todo;
  today: string;
  projects: Project[];
  areas: Area[];
  actions: TodoActions;
  onClose: () => void;
  id?: string;
}

export default function TodoDetail({
  todo,
  today,
  projects,
  areas,
  actions,
  onClose,
  id,
}: TodoDetailProps) {
  const [title, setTitle] = useState(todo.text);
  const [notes, setNotes] = useState(todo.notes);

  useEffect(() => setTitle(todo.text), [todo.text]);
  useEffect(() => setNotes(todo.notes), [todo.notes]);

  const label = todo.text;
  const update = (changes: TodoChanges) => actions.onUpdate(todo.id, changes);

  function commitTitle() {
    const next = title.trim();
    if (!next) setTitle(todo.text);
    else if (next !== todo.text) update({ text: next });
  }

  function commitNotes() {
    if (notes !== todo.notes) update({ notes });
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    commitTitle();
    commitNotes();
    onClose();
  }

  const isToday = todo.when === today && !todo.evening;
  const isEvening = todo.when === today && todo.evening;
  const isSomeday = todo.when === 'someday';
  const looseProjects = projects.filter((p) => p.areaId === null);

  return (
    <div className="todo-detail" id={id} onKeyDown={handleKeyDown}>
      <input
        className="todo-detail__title"
        type="text"
        value={title}
        aria-label={`Title for ${label}`}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commitTitle}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitTitle();
          }
        }}
      />
      <textarea
        className="todo-detail__notes"
        value={notes}
        rows={3}
        placeholder="Notes"
        aria-label={`Notes for ${label}`}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={commitNotes}
      />

      <ChecklistEditor
        todoText={label}
        items={todo.checklist}
        onAdd={(text) => actions.onAddChecklistItem(todo.id, text)}
        onToggle={(itemId) => actions.onToggleChecklistItem(todo.id, itemId)}
        onRemove={(itemId) => actions.onRemoveChecklistItem(todo.id, itemId)}
      />

      <TagEditor
        todoText={label}
        tags={todo.tags}
        onAdd={(raw) => actions.onAddTag(todo.id, raw)}
        onRemove={(tag) => actions.onRemoveTag(todo.id, tag)}
      />

      <div className="todo-detail__fields">
        <fieldset className="todo-detail__field">
          <legend className="todo-detail__legend">When</legend>
          <div className="segmented">
            <button
              type="button"
              className="chip-button"
              aria-pressed={isToday}
              onClick={() => update({ when: today, evening: false })}
            >
              <StarIcon className="icon--today" size={14} /> Today
            </button>
            <button
              type="button"
              className="chip-button"
              aria-pressed={isEvening}
              onClick={() => update({ when: today, evening: true })}
            >
              <MoonIcon className="icon--evening" size={14} /> This Evening
            </button>
            <button
              type="button"
              className="chip-button"
              aria-pressed={isSomeday}
              onClick={() => update({ when: 'someday', evening: false })}
            >
              <ArchiveIcon className="icon--someday" size={14} /> Someday
            </button>
            <input
              className="field field--small"
              type="date"
              aria-label={`When for ${label}`}
              value={isISODate(todo.when) ? todo.when : ''}
              onChange={(e) =>
                update(e.target.value ? { when: e.target.value, evening: false } : { when: null })
              }
            />
            {todo.when !== null && (
              <button
                type="button"
                className="chip-button chip-button--quiet"
                aria-label="Clear when"
                onClick={() => update({ when: null, evening: false })}
              >
                Clear
              </button>
            )}
          </div>
        </fieldset>

        <fieldset className="todo-detail__field">
          <legend className="todo-detail__legend">
            <FlagIcon className="icon--deadline" size={14} /> Deadline
          </legend>
          <div className="segmented">
            <input
              className="field field--small"
              type="date"
              aria-label={`Deadline for ${label}`}
              value={todo.deadline ?? ''}
              onChange={(e) => update({ deadline: e.target.value || null })}
            />
            {todo.deadline !== null && (
              <button
                type="button"
                className="chip-button chip-button--quiet"
                aria-label="Clear deadline"
                onClick={() => update({ deadline: null })}
              >
                Clear
              </button>
            )}
          </div>
        </fieldset>

        <div className="todo-detail__field">
          <label className="todo-detail__legend" htmlFor={`${id ?? todo.id}-project`}>
            Project
          </label>
          <select
            id={`${id ?? todo.id}-project`}
            className="field field--small"
            aria-label={`Project for ${label}`}
            value={todo.projectId ?? ''}
            onChange={(e) =>
              update({ projectId: e.target.value === '' ? null : Number(e.target.value) })
            }
          >
            <option value="">No project</option>
            {looseProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
            {areas.map((a) => {
              const inArea = projects.filter((p) => p.areaId === a.id);
              if (inArea.length === 0) return null;
              return (
                <optgroup key={a.id} label={a.title}>
                  {inArea.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </div>
      </div>

      <div className="todo-detail__actions">
        <button
          type="button"
          className="button button--small button--danger"
          aria-label={`Delete ${label}`}
          onClick={() => actions.onDelete(todo.id)}
        >
          Delete
        </button>
        <button type="button" className="button button--small" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
