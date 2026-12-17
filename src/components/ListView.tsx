/*
 * The main pane: list title, tag filter, add form and the list's sections.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { formatRelative } from '../dates';
import {
  anytime,
  filterByTag,
  inbox,
  logbookGroups,
  projectProgress,
  projectTodos,
  search,
  someday,
  tagsIn,
  todayList,
  upcoming,
} from '../lists';
import type { ProjectChanges } from '../store';
import type { AppState, ListId, Project, SmartListId, Todo } from '../types';
import AddTodoForm from './AddTodoForm';
import { LIST_META, MoonIcon, ProgressPie, SearchIcon, TagIcon } from './Icons';
import type { TodoActions } from './TodoDetail';
import TodoList from './TodoList';

interface ListViewProps {
  state: AppState;
  selected: ListId;
  today: string;
  query: string;
  tagFilter: string | null;
  onTagFilter: (tag: string | null) => void;
  expandedId: number | null;
  onExpand: (id: number | null) => void;
  onAdd: (text: string) => void;
  onToggle: (id: number) => void;
  actions: TodoActions;
  onUpdateProject: (id: number, changes: ProjectChanges) => void;
  onDeleteProject: (id: number) => void;
}

interface Section {
  key: string;
  heading?: ReactNode;
  label: string;
  todos: Todo[];
  showWhen: boolean;
  showProject: boolean;
}

const EMPTY_TEXT: Record<SmartListId, string> = {
  inbox: 'No todos yet.',
  today: 'Nothing scheduled for today.',
  upcoming: 'Nothing upcoming.',
  anytime: 'Nothing to do anytime.',
  someday: 'Nothing for someday.',
  logbook: 'Logbook is empty.',
};

function dateHeading(date: string, today: string) {
  const day = Number(date.slice(8, 10));
  return (
    <>
      <span className="section__day" aria-hidden="true">
        {day}
      </span>
      {formatRelative(date, today)}
    </>
  );
}

function ProjectHeader({
  project,
  onUpdate,
  onDelete,
  areas,
}: {
  project: Project;
  onUpdate: (changes: ProjectChanges) => void;
  onDelete: () => void;
  areas: AppState['areas'];
}) {
  const [title, setTitle] = useState(project.title);
  const [notes, setNotes] = useState(project.notes);
  useEffect(() => setTitle(project.title), [project.title]);
  useEffect(() => setNotes(project.notes), [project.notes]);

  function commitTitle() {
    const next = title.trim();
    if (!next) setTitle(project.title);
    else if (next !== project.title) onUpdate({ title: next });
  }

  return (
    <div className="project-header">
      <textarea
        className="project-header__notes"
        rows={2}
        placeholder="Notes"
        aria-label="Project notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => notes !== project.notes && onUpdate({ notes })}
      />
      <details className="project-header__settings">
        <summary>Project settings</summary>
        <div className="project-header__fields">
          <input
            className="field field--small"
            type="text"
            aria-label="Project title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitTitle();
              }
            }}
          />
          <select
            className="field field--small"
            aria-label={`Area for ${project.title}`}
            value={project.areaId ?? ''}
            onChange={(e) =>
              onUpdate({ areaId: e.target.value === '' ? null : Number(e.target.value) })
            }
          >
            <option value="">No area</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="button button--small button--danger"
            aria-label="Delete project"
            onClick={onDelete}
          >
            Delete project
          </button>
        </div>
      </details>
    </div>
  );
}

export default function ListView({
  state,
  selected,
  today,
  query,
  tagFilter,
  onTagFilter,
  expandedId,
  onExpand,
  onAdd,
  onToggle,
  actions,
  onUpdateProject,
  onDeleteProject,
}: ListViewProps) {
  const { todos, projects, areas } = state;
  const searching = query.trim() !== '';
  const project = selected.startsWith('project/')
    ? projects.find((p) => `project/${p.id}` === selected)
    : undefined;

  let title: string;
  let icon: ReactNode;
  let sections: Section[];
  let emptyText: string;
  let placeholder: string | null = null;

  const plain = (items: Todo[], extra: Partial<Section> = {}): Section => ({
    key: 'main',
    label: 'Todos',
    todos: items,
    showWhen: true,
    showProject: true,
    ...extra,
  });

  if (searching) {
    title = 'Search results';
    icon = <SearchIcon className="list-title__icon icon--search" size={28} />;
    sections = [plain(search(todos, query), { label: 'Search results' })];
    emptyText = `No results for “${query.trim()}”.`;
  } else if (project) {
    const { done, total } = projectProgress(todos, project.id);
    title = project.title;
    icon = (
      <ProgressPie
        className="list-title__icon icon--project"
        size={28}
        done={done}
        total={total}
        label={`${done} of ${total} done`}
      />
    );
    sections = [plain(projectTodos(todos, project.id, today), { showProject: false })];
    emptyText = 'No todos in this project yet.';
    placeholder = `New To-Do in ${project.title}`;
  } else {
    const listId = selected as SmartListId;
    const { title: listTitle, Icon } = LIST_META[listId];
    title = listTitle;
    icon = <Icon className={`list-title__icon icon--${listId}`} size={28} />;
    emptyText = EMPTY_TEXT[listId];
    placeholder = listId === 'logbook' ? null : `New To-Do in ${listTitle}`;
    switch (listId) {
      case 'inbox':
        sections = [plain(inbox(todos, today), { showWhen: false })];
        placeholder = 'What needs to be done?';
        break;
      case 'today': {
        const { day, evening } = todayList(todos, today);
        sections = [
          plain(day, { showWhen: false }),
          {
            key: 'evening',
            heading: (
              <>
                <MoonIcon className="icon--evening" size={16} /> This Evening
              </>
            ),
            label: 'This Evening',
            todos: evening,
            showWhen: false,
            showProject: true,
          },
        ];
        break;
      }
      case 'upcoming':
        sections = upcoming(todos, today).map((g) => ({
          key: g.date,
          heading: dateHeading(g.date, today),
          label: formatRelative(g.date, today),
          todos: g.todos,
          showWhen: false,
          showProject: true,
        }));
        break;
      case 'anytime':
        sections = [plain(anytime(todos, today))];
        break;
      case 'someday':
        sections = [plain(someday(todos), { showWhen: false })];
        break;
      case 'logbook':
        sections = logbookGroups(todos).map((g) => ({
          key: g.date,
          heading: formatRelative(g.date, today),
          label: `Completed ${formatRelative(g.date, today)}`,
          todos: g.todos,
          showWhen: false,
          showProject: true,
        }));
        break;
    }
  }

  const tags = tagsIn(sections.flatMap((s) => s.todos));
  if (tagFilter !== null && !tags.includes(tagFilter)) tags.push(tagFilter);
  const visible = sections
    .map((s) => ({ ...s, todos: filterByTag(s.todos, tagFilter) }))
    .filter((s) => s.todos.length > 0);

  const listProps = {
    today,
    onToggle,
    projects,
    areas,
    expandedId,
    onExpand,
    actions,
  };

  return (
    <section className="list-view" aria-labelledby="list-title">
      <header className="list-view__header">
        <div className="list-title">
          {icon}
          <h1 className="list-title__text" id="list-title">
            {title}
          </h1>
        </div>
        {project && !searching && (
          <ProjectHeader
            key={project.id}
            project={project}
            areas={areas}
            onUpdate={(changes) => onUpdateProject(project.id, changes)}
            onDelete={() => onDeleteProject(project.id)}
          />
        )}
        {tags.length > 0 && (
          <div className="tag-filter" role="group" aria-label="Filter by tag">
            <TagIcon size={14} className="tag-filter__icon" />
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="chip-button"
                aria-pressed={tagFilter === tag}
                onClick={() => onTagFilter(tagFilter === tag ? null : tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </header>

      {placeholder !== null && !searching && <AddTodoForm onAdd={onAdd} placeholder={placeholder} />}

      {visible.length === 0 ? (
        <p className="todo-list__empty">{emptyText}</p>
      ) : (
        visible.map((s) => (
          <div className="section" key={s.key}>
            {s.heading && <h2 className="section__title">{s.heading}</h2>}
            <TodoList
              {...listProps}
              todos={s.todos}
              label={s.label}
              showWhen={s.showWhen}
              showProject={s.showProject}
            />
          </div>
        ))
      )}
    </section>
  );
}
