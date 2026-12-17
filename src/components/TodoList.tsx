import { formatRelative, isISODate } from '../dates';
import { isOverdue } from '../lists';
import type { Area, Project, Todo } from '../types';
import { ArchiveIcon, ChecklistIcon, ChevronIcon, FlagIcon, MoonIcon, NotesIcon, StarIcon } from './Icons';
import TodoDetail, { type TodoActions } from './TodoDetail';

interface TodoListProps {
  todos: Todo[];
  /** Local `YYYY-MM-DD`; used for relative dates and overdue flags. */
  today?: string;
  onToggle: (id: number) => void;
  /** Accessible name of the list. */
  label?: string;
  emptyText?: string;
  projects?: Project[];
  areas?: Area[];
  /** Show the project name on each row (off inside a project view). */
  showProject?: boolean;
  /** Show the When date on each row (off where the list is already grouped by date). */
  showWhen?: boolean;
  expandedId?: number | null;
  onExpand?: (id: number | null) => void;
  /** Needed to render the inline detail editor for the expanded row. */
  actions?: TodoActions;
}

function detailsToggleId(id: number) {
  return `todo-${id}-details-toggle`;
}

function WhenChip({ todo, today }: { todo: Todo; today: string }) {
  if (todo.when === 'someday') {
    return (
      <span className="todo-meta__item todo-meta__when">
        <ArchiveIcon className="icon--someday" size={12} /> Someday
      </span>
    );
  }
  if (!isISODate(todo.when)) return null;
  if (todo.when <= today) {
    return todo.evening && todo.when === today ? (
      <span className="todo-meta__item todo-meta__when">
        <MoonIcon className="icon--evening" size={12} /> This Evening
      </span>
    ) : (
      <span className="todo-meta__item todo-meta__when">
        <StarIcon className="icon--today" size={12} /> Today
      </span>
    );
  }
  return <span className="todo-meta__item todo-meta__when">{formatRelative(todo.when, today)}</span>;
}

function TodoMeta({
  todo,
  today,
  projectName,
  showWhen,
}: {
  todo: Todo;
  today: string;
  projectName: string | null;
  showWhen: boolean;
}) {
  const done = todo.checklist.filter((i) => i.completed).length;
  const hasWhen = showWhen && todo.when !== null;
  const hasAny =
    hasWhen ||
    todo.deadline !== null ||
    projectName !== null ||
    todo.checklist.length > 0 ||
    todo.notes.trim() !== '' ||
    todo.tags.length > 0;
  if (!hasAny) return null;

  const overdue = isOverdue(todo, today);

  return (
    <div className="todo-meta">
      {hasWhen && <WhenChip todo={todo} today={today} />}
      {projectName !== null && (
        <span className="todo-meta__item todo-meta__project">{projectName}</span>
      )}
      {todo.notes.trim() !== '' && (
        <span className="todo-meta__item todo-meta__notes" role="img" aria-label="Has notes">
          <NotesIcon size={12} />
        </span>
      )}
      {todo.checklist.length > 0 && (
        <span
          className="todo-meta__item todo-meta__checklist"
          title={`${done} of ${todo.checklist.length} checklist items done`}
        >
          <ChecklistIcon size={12} /> {done}/{todo.checklist.length}
        </span>
      )}
      {todo.tags.map((tag) => (
        <span key={tag} className="todo-meta__item todo-meta__tag">
          {tag}
        </span>
      ))}
      {todo.deadline !== null && (
        <span
          className={`todo-meta__item todo-meta__deadline${overdue ? ' todo-meta__deadline--overdue' : ''}`}
        >
          <FlagIcon size={12} /> {overdue ? 'Overdue' : 'Due'} {formatRelative(todo.deadline, today)}
        </span>
      )}
    </div>
  );
}

export default function TodoList({
  todos,
  today = '1970-01-01',
  onToggle,
  label = 'Todos',
  emptyText = 'No todos yet.',
  projects = [],
  areas = [],
  showProject = true,
  showWhen = true,
  expandedId = null,
  onExpand,
  actions,
}: TodoListProps) {
  if (todos.length === 0) {
    return <p className="todo-list__empty">{emptyText}</p>;
  }

  const projectTitles = new Map(projects.map((p) => [p.id, p.title]));

  function close(id: number) {
    onExpand?.(null);
    document.getElementById(detailsToggleId(id))?.focus();
  }

  return (
    <ul className="todo-list" aria-label={label}>
      {todos.map((todo) => {
        const expanded = expandedId === todo.id;
        const projectName =
          showProject && todo.projectId !== null ? (projectTitles.get(todo.projectId) ?? null) : null;
        const detailId = `todo-${todo.id}-detail`;
        return (
          <li
            key={todo.id}
            className={`todo-list__item${todo.completed ? ' todo-list__item--completed' : ''}${
              expanded ? ' todo-list__item--expanded' : ''
            }`}
          >
            <div
              className="todo-list__row"
              onDoubleClick={(e) => {
                if (!onExpand || (e.target as HTMLElement).closest('input, button')) return;
                onExpand(expanded ? null : todo.id);
              }}
            >
              <label className="todo-list__label">
                <input
                  type="checkbox"
                  className="checkbox todo-list__checkbox"
                  checked={todo.completed}
                  onChange={() => onToggle(todo.id)}
                />
                <span className="todo-list__text">{todo.text}</span>
              </label>
              {onExpand && (
                <button
                  type="button"
                  id={detailsToggleId(todo.id)}
                  className="icon-button todo-list__disclosure"
                  aria-label={`Open details for ${todo.text}`}
                  aria-expanded={expanded}
                  aria-controls={expanded ? detailId : undefined}
                  onClick={() => onExpand(expanded ? null : todo.id)}
                >
                  <ChevronIcon size={16} />
                </button>
              )}
            </div>
            {!expanded && (
              <TodoMeta todo={todo} today={today} projectName={projectName} showWhen={showWhen} />
            )}
            {expanded && actions && (
              <TodoDetail
                id={detailId}
                todo={todo}
                today={today}
                projects={projects}
                areas={areas}
                actions={actions}
                onClose={() => close(todo.id)}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
