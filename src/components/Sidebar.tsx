/*
 * Left-hand navigation: brand, Quick Find, smart lists, the blog, projects and areas.
 * Items are links (no <ul>/<li>) so they don't mix with the to-do list items.
 */
import { useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { counts as countLists, projectProgress } from '../lists';
import type { Area, ListId, Project, SmartListId, Todo } from '../types';
import { AreaIcon, LIST_META, NotesIcon, PlusIcon, ProgressPie, SearchIcon } from './Icons';

interface SidebarProps {
  todos: Todo[];
  projects: Project[];
  areas: Area[];
  today: string;
  selected: ListId;
  onSelect: (id: ListId) => void;
  query: string;
  onQuery: (query: string) => void;
  onAddProject: (title: string, areaId: number | null) => void;
  onAddArea: (title: string) => void;
  onDeleteArea: (id: number) => void;
  id?: string;
  className?: string;
}

const SMART_GROUPS: SmartListId[][] = [
  ['inbox'],
  ['today', 'upcoming', 'anytime', 'someday'],
  ['logbook'],
];

interface NavLinkProps {
  id: ListId;
  selected: ListId;
  onSelect: (id: ListId) => void;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}

function NavLink({ id, selected, onSelect, icon, children, className }: NavLinkProps) {
  const current = id === selected;
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    onSelect(id);
  }
  return (
    <a
      href={`#/${id}`}
      className={`sidebar__link${current ? ' sidebar__link--current' : ''}${className ? ` ${className}` : ''}`}
      aria-current={current ? 'page' : undefined}
      onClick={handleClick}
    >
      {icon}
      {children}
    </a>
  );
}

function Count({ value, className = '' }: { value: number; className?: string }) {
  if (value === 0) return null;
  // The leading space keeps the link's accessible name readable ("Today 1").
  return (
    <>
      {' '}
      <span className={`sidebar__count ${className}`.trim()}>{value}</span>
    </>
  );
}

export default function Sidebar({
  todos,
  projects,
  areas,
  today,
  selected,
  onSelect,
  query,
  onQuery,
  onAddProject,
  onAddArea,
  onDeleteArea,
  id,
  className,
}: SidebarProps) {
  const [creating, setCreating] = useState<'project' | 'area' | null>(null);
  const [name, setName] = useState('');
  const [areaId, setAreaId] = useState('');
  const c = countLists(todos, today);

  function startCreating(kind: 'project' | 'area') {
    setCreating(kind);
    setName('');
    setAreaId('');
  }

  function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = name.trim();
    if (!title) return;
    if (creating === 'project') onAddProject(title, areaId === '' ? null : Number(areaId));
    else onAddArea(title);
    setCreating(null);
  }

  function projectLink(p: Project) {
    const { done, total } = projectProgress(todos, p.id);
    return (
      <NavLink
        key={p.id}
        id={`project/${p.id}`}
        selected={selected}
        onSelect={onSelect}
        icon={<ProgressPie className="icon--project" done={done} total={total} />}
      >
        <span className="sidebar__label">{p.title}</span>
        <Count value={c.projects[p.id] ?? 0} />
      </NavLink>
    );
  }

  return (
    <aside className={`sidebar${className ? ` ${className}` : ''}`} id={id}>
      <div className="sidebar__brand">todo-blue</div>

      <div className="sidebar__search">
        <SearchIcon size={14} className="sidebar__search-icon" />
        <input
          type="search"
          className="sidebar__search-input"
          placeholder="Quick Find"
          aria-label="Quick find"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.stopPropagation();
              onQuery('');
            }
          }}
        />
      </div>

      <nav className="sidebar__nav" aria-label="Lists">
        {SMART_GROUPS.map((group) => (
          <div className="sidebar__group" key={group[0]}>
            {group.map((listId) => {
              const { title, Icon } = LIST_META[listId];
              return (
                <NavLink
                  key={listId}
                  id={listId}
                  selected={selected}
                  onSelect={onSelect}
                  icon={<Icon className={`icon--${listId}`} />}
                >
                  <span className="sidebar__label">{title}</span>
                  {listId === 'inbox' && <Count value={c.inbox} />}
                  {listId === 'today' && (
                    <>
                      {c.todayDue > 0 && ' '}
                      {c.todayDue > 0 && (
                        <span
                          className="sidebar__count sidebar__count--due"
                          title={`${c.todayDue} due or overdue`}
                        >
                          {c.todayDue}
                        </span>
                      )}
                      <Count value={c.today} />
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}

        <div className="sidebar__group sidebar__blog">
          <div className="sidebar__section-title">Blog</div>
          <NavLink
            id="blog/new"
            selected={selected}
            onSelect={onSelect}
            icon={<NotesIcon className="icon--blog" />}
          >
            <span className="sidebar__label">New post</span>
          </NavLink>
        </div>

        {projects.some((p) => p.areaId === null) && (
          <div className="sidebar__group">
            {projects.filter((p) => p.areaId === null).map(projectLink)}
          </div>
        )}

        {areas.map((a) => (
          <div className="sidebar__group sidebar__area" key={a.id}>
            <div className="sidebar__area-title">
              <AreaIcon size={16} className="icon--area" />
              <span className="sidebar__label">{a.title}</span>
              <button
                type="button"
                className="icon-button sidebar__area-delete"
                aria-label={`Delete area ${a.title}`}
                onClick={() => onDeleteArea(a.id)}
              >
                ×
              </button>
            </div>
            {projects.filter((p) => p.areaId === a.id).map(projectLink)}
          </div>
        ))}
      </nav>

      <div className="sidebar__footer">
        {creating ? (
          <form className="sidebar__create" onSubmit={handleCreate}>
            <input
              className="field field--small"
              type="text"
              value={name}
              autoFocus
              placeholder={creating === 'project' ? 'Project name' : 'Area name'}
              aria-label={creating === 'project' ? 'New project name' : 'New area name'}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setCreating(null);
                }
              }}
            />
            {creating === 'project' && areas.length > 0 && (
              <select
                className="field field--small"
                aria-label="Area for new project"
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
              >
                <option value="">No area</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            )}
            <div className="sidebar__create-actions">
              <button className="button button--small button--primary" type="submit">
                {creating === 'project' ? 'Create project' : 'Create area'}
              </button>
              <button className="button button--small" type="button" onClick={() => setCreating(null)}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="sidebar__create-buttons">
            <button
              type="button"
              className="sidebar__new"
              onClick={() => startCreating('project')}
            >
              <PlusIcon size={14} /> New Project
            </button>
            <button type="button" className="sidebar__new" onClick={() => startCreating('area')}>
              <PlusIcon size={14} /> New Area
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
