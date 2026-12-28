import { useCallback, useEffect, useReducer, useState } from 'react';
import ListView from './components/ListView';
import { MenuIcon } from './components/Icons';
import NewPostForm from './components/NewPostForm';
import Sidebar from './components/Sidebar';
import type { TodoActions } from './components/TodoDetail';
import { addDays, todayISO } from './dates';
import { loadState, reducer, saveState, type TodoChanges } from './store';
import type { ListId, SmartListId } from './types';

const SMART_LISTS: SmartListId[] = ['inbox', 'today', 'upcoming', 'anytime', 'someday', 'logbook'];

/**
 * `#/today` → 'today', `#/project/3` → 'project/3', `#/blog/new` → 'blog/new';
 * anything else → null.
 */
export function parseHash(hash: string): ListId | null {
  const path = hash.replace(/^#\/?/, '');
  if ((SMART_LISTS as string[]).includes(path)) return path as SmartListId;
  if (path === 'blog/new') return 'blog/new';
  const match = /^project\/(\d+)$/.exec(path);
  return match ? `project/${Number(match[1])}` : null;
}

function projectIdOf(id: ListId): number | null {
  return id.startsWith('project/') ? Number(id.slice('project/'.length)) : null;
}

/** Fields a new to-do gets when added while a given list is shown. */
function defaultsFor(id: ListId, today: string): TodoChanges {
  const projectId = projectIdOf(id);
  if (projectId !== null) return { projectId };
  switch (id as SmartListId) {
    case 'today':
    case 'anytime':
      return { when: today };
    case 'upcoming':
      return { when: addDays(today, 1) };
    case 'someday':
      return { when: 'someday' };
    default:
      return {};
  }
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

const systemNow = () => new Date();

interface AppProps {
  /** Clock used to work out "today"; injectable for tests. */
  now?: () => Date;
}

export default function App({ now = systemNow }: AppProps) {
  const [state, dispatch] = useReducer(reducer, undefined, () => loadState());
  const [selected, setSelected] = useState<ListId>(() => parseHash(window.location.hash) ?? 'inbox');
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [, setTick] = useState(0);

  const today = todayISO(now);

  // Persist every change.
  useEffect(() => saveState(state), [state]);

  // Re-render periodically so "today" rolls over at midnight.
  useEffect(() => {
    const timer = window.setInterval(() => setTick((n) => n + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // A stale project route (deleted project) falls back to the Inbox.
  const projectId = projectIdOf(selected);
  const view: ListId =
    projectId !== null && !state.projects.some((p) => p.id === projectId) ? 'inbox' : selected;

  // Mirror the view to the URL hash, and follow back/forward navigation.
  useEffect(() => {
    const hash = `#/${view}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }, [view]);

  useEffect(() => {
    function onHashChange() {
      const next = parseHash(window.location.hash);
      if (next) setSelected(next);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const select = useCallback((id: ListId) => {
    setSelected(id);
    setQuery('');
    setTagFilter(null);
    setExpandedId(null);
    setDrawerOpen(false);
  }, []);

  // Global shortcuts: `n` focuses New todo; Escape closes the detail, then clears search.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (expandedId !== null) setExpandedId(null);
        else if (query) setQuery('');
        else setDrawerOpen(false);
        return;
      }
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditable(e.target)) {
        const input = document.getElementById('new-todo');
        if (input) {
          e.preventDefault();
          input.focus();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedId, query]);

  function addTodo(text: string) {
    const fields = { ...defaultsFor(view, today), ...(tagFilter ? { tags: [tagFilter] } : {}) };
    dispatch({ type: 'addTodo', text, today, fields });
  }

  const actions: TodoActions = {
    onUpdate: (id, changes) => dispatch({ type: 'updateTodo', id, changes }),
    onDelete: (id) => {
      dispatch({ type: 'deleteTodo', id });
      setExpandedId(null);
    },
    onAddTag: (id, raw) => dispatch({ type: 'addTag', id, raw }),
    onRemoveTag: (id, tag) => dispatch({ type: 'removeTag', id, tag }),
    onAddChecklistItem: (id, text) => dispatch({ type: 'addChecklistItem', id, text }),
    onToggleChecklistItem: (id, itemId) => dispatch({ type: 'toggleChecklistItem', id, itemId }),
    onRemoveChecklistItem: (id, itemId) => dispatch({ type: 'removeChecklistItem', id, itemId }),
  };

  function addProject(title: string, areaId: number | null) {
    const id = state.nextProjectId;
    dispatch({ type: 'addProject', title, areaId });
    select(`project/${id}`);
  }

  function deleteProject(id: number) {
    const project = state.projects.find((p) => p.id === id);
    if (!project) return;
    const ok = window.confirm(
      `Delete the project “${project.title}”? Its to-dos will be moved to the Inbox.`,
    );
    if (!ok) return;
    dispatch({ type: 'deleteProject', id });
    select('inbox');
  }

  function publishPost(title: string, body: string) {
    dispatch({ type: 'addPost', title, body, today });
  }

  function searchFor(q: string) {
    setQuery(q);
    setExpandedId(null);
  }

  return (
    <div className={`layout${drawerOpen ? ' layout--drawer-open' : ''}`}>
      <div className="topbar">
        <button
          type="button"
          className="topbar__menu"
          aria-expanded={drawerOpen}
          aria-controls="sidebar"
          onClick={() => setDrawerOpen((open) => !open)}
        >
          <MenuIcon size={18} /> Lists
        </button>
      </div>
      <Sidebar
        id="sidebar"
        className={drawerOpen ? 'sidebar--open' : undefined}
        todos={state.todos}
        projects={state.projects}
        areas={state.areas}
        today={today}
        selected={view}
        onSelect={select}
        query={query}
        onQuery={searchFor}
        onAddProject={addProject}
        onAddArea={(title) => dispatch({ type: 'addArea', title })}
        onDeleteArea={(id) => dispatch({ type: 'deleteArea', id })}
      />
      <main className="main">
        {view === 'blog/new' && !query.trim() ? (
          <NewPostForm onPublish={publishPost} />
        ) : (
          <ListView
            state={state}
            selected={view}
            today={today}
            query={query}
            tagFilter={tagFilter}
            onTagFilter={setTagFilter}
            expandedId={expandedId}
            onExpand={setExpandedId}
            onAdd={addTodo}
            onToggle={(id) => dispatch({ type: 'toggleTodo', id, today })}
            actions={actions}
            onUpdateProject={(id, changes) => dispatch({ type: 'updateProject', id, changes })}
            onDeleteProject={deleteProject}
          />
        )}
      </main>
    </div>
  );
}
