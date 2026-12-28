/*
 * App state: a pure reducer plus localStorage persistence.
 *
 * Anything date-dependent (creation and completion dates) is passed in the
 * action payload as a local `YYYY-MM-DD` string, so the reducer never reads
 * the clock.
 *
 * Persistence: everything is stored under one versioned key. Additive fields
 * (such as `posts`) get defaults in `parseState`, so older saved data keeps
 * loading without a version bump. For an incompatible schema change, bump
 * STORAGE_VERSION and add a migration in `loadState`.
 */
import { isISODate } from './dates';
import { addTag } from './tags';
import type { AppState, Area, BlogPost, ChecklistItem, Project, Todo, When } from './types';

export const STORAGE_KEY = 'todo-blue:v1';
export const STORAGE_VERSION = 1;

/** Fields of a to-do that `updateTodo` may change. */
export type TodoChanges = Partial<
  Pick<Todo, 'text' | 'notes' | 'when' | 'evening' | 'deadline' | 'projectId'>
>;

export type ProjectChanges = Partial<Pick<Project, 'title' | 'notes' | 'areaId'>>;

export type Action =
  | { type: 'addTodo'; text: string; today: string; fields?: TodoChanges & { tags?: string[] } }
  | { type: 'updateTodo'; id: number; changes: TodoChanges }
  | { type: 'toggleTodo'; id: number; today: string }
  | { type: 'deleteTodo'; id: number }
  | { type: 'addTag'; id: number; raw: string }
  | { type: 'removeTag'; id: number; tag: string }
  | { type: 'addChecklistItem'; id: number; text: string }
  | { type: 'toggleChecklistItem'; id: number; itemId: number }
  | { type: 'removeChecklistItem'; id: number; itemId: number }
  | { type: 'addProject'; title: string; areaId?: number | null }
  | { type: 'updateProject'; id: number; changes: ProjectChanges }
  | { type: 'deleteProject'; id: number }
  | { type: 'addArea'; title: string }
  | { type: 'deleteArea'; id: number }
  | { type: 'addPost'; title: string; body: string; today: string };

export function emptyState(): AppState {
  return {
    version: STORAGE_VERSION,
    todos: [],
    projects: [],
    areas: [],
    posts: [],
    nextTodoId: 1,
    nextProjectId: 1,
    nextAreaId: 1,
    nextChecklistId: 1,
    nextPostId: 1,
  };
}

/** Builds a complete to-do from a partial one, filling defaults. */
export function makeTodo(partial: Partial<Todo> & Pick<Todo, 'id' | 'text'>): Todo {
  return {
    completed: false,
    tags: [],
    notes: '',
    checklist: [],
    when: null,
    evening: false,
    deadline: null,
    projectId: null,
    createdAt: '1970-01-01',
    completedAt: null,
    ...partial,
  };
}

function mapTodo(state: AppState, id: number, fn: (t: Todo) => Todo): AppState {
  return { ...state, todos: state.todos.map((t) => (t.id === id ? fn(t) : t)) };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'addTodo': {
      const text = action.text.trim();
      if (!text) return state;
      const todo = makeTodo({
        ...action.fields,
        id: state.nextTodoId,
        text,
        createdAt: action.today,
      });
      // Evening only makes sense for a dated to-do.
      if (!isISODate(todo.when)) todo.evening = false;
      return { ...state, todos: [...state.todos, todo], nextTodoId: state.nextTodoId + 1 };
    }

    case 'updateTodo':
      return mapTodo(state, action.id, (t) => {
        const next = { ...t, ...action.changes };
        if (typeof action.changes.text === 'string') {
          const text = action.changes.text.trim();
          next.text = text || t.text;
        }
        if (!isISODate(next.when)) next.evening = false;
        return next;
      });

    case 'toggleTodo':
      return mapTodo(state, action.id, (t) =>
        t.completed
          ? { ...t, completed: false, completedAt: null }
          : { ...t, completed: true, completedAt: action.today },
      );

    case 'deleteTodo':
      return { ...state, todos: state.todos.filter((t) => t.id !== action.id) };

    case 'addTag':
      return mapTodo(state, action.id, (t) => {
        const tags = addTag(t.tags, action.raw);
        return tags === t.tags ? t : { ...t, tags };
      });

    case 'removeTag':
      return mapTodo(state, action.id, (t) => ({
        ...t,
        tags: t.tags.filter((x) => x !== action.tag),
      }));

    case 'addChecklistItem': {
      const text = action.text.trim();
      if (!text || !state.todos.some((t) => t.id === action.id)) return state;
      const item: ChecklistItem = { id: state.nextChecklistId, text, completed: false };
      return {
        ...mapTodo(state, action.id, (t) => ({ ...t, checklist: [...t.checklist, item] })),
        nextChecklistId: state.nextChecklistId + 1,
      };
    }

    case 'toggleChecklistItem':
      return mapTodo(state, action.id, (t) => ({
        ...t,
        checklist: t.checklist.map((i) =>
          i.id === action.itemId ? { ...i, completed: !i.completed } : i,
        ),
      }));

    case 'removeChecklistItem':
      return mapTodo(state, action.id, (t) => ({
        ...t,
        checklist: t.checklist.filter((i) => i.id !== action.itemId),
      }));

    case 'addProject': {
      const title = action.title.trim();
      if (!title) return state;
      const project: Project = {
        id: state.nextProjectId,
        title,
        notes: '',
        areaId: action.areaId ?? null,
      };
      return {
        ...state,
        projects: [...state.projects, project],
        nextProjectId: state.nextProjectId + 1,
      };
    }

    case 'updateProject':
      return {
        ...state,
        projects: state.projects.map((p) => {
          if (p.id !== action.id) return p;
          const next = { ...p, ...action.changes };
          if (typeof action.changes.title === 'string') {
            next.title = action.changes.title.trim() || p.title;
          }
          return next;
        }),
      };

    case 'deleteProject':
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.id),
        todos: state.todos.map((t) => (t.projectId === action.id ? { ...t, projectId: null } : t)),
      };

    case 'addArea': {
      const title = action.title.trim();
      if (!title) return state;
      const area: Area = { id: state.nextAreaId, title };
      return { ...state, areas: [...state.areas, area], nextAreaId: state.nextAreaId + 1 };
    }

    case 'deleteArea':
      return {
        ...state,
        areas: state.areas.filter((a) => a.id !== action.id),
        projects: state.projects.map((p) => (p.areaId === action.id ? { ...p, areaId: null } : p)),
      };

    case 'addPost': {
      const title = action.title.trim();
      if (!title) return state;
      const post: BlogPost = {
        id: state.nextPostId,
        title,
        body: action.body,
        createdAt: action.today,
      };
      return { ...state, posts: [...state.posts, post], nextPostId: state.nextPostId + 1 };
    }
  }
}

/* ---------- Persistence ---------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asId(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asDate(value: unknown): string | null {
  return isISODate(value) ? value : null;
}

function parseWhen(value: unknown): When {
  if (value === 'someday') return 'someday';
  return asDate(value);
}

function parseChecklist(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw): ChecklistItem[] => {
    if (!isRecord(raw)) return [];
    const id = asId(raw.id);
    const text = asString(raw.text).trim();
    if (id === null || !text) return [];
    return [{ id, text, completed: raw.completed === true }];
  });
}

function parseTodo(raw: unknown): Todo | null {
  if (!isRecord(raw)) return null;
  const id = asId(raw.id);
  const text = asString(raw.text).trim();
  if (id === null || !text) return null;
  const when = parseWhen(raw.when);
  const completed = raw.completed === true;
  return {
    id,
    text,
    completed,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t): t is string => typeof t === 'string') : [],
    notes: asString(raw.notes),
    checklist: parseChecklist(raw.checklist),
    when,
    evening: isISODate(when) && raw.evening === true,
    deadline: asDate(raw.deadline),
    projectId: asId(raw.projectId),
    createdAt: asDate(raw.createdAt) ?? '1970-01-01',
    completedAt: completed ? (asDate(raw.completedAt) ?? '1970-01-01') : null,
  };
}

function parseProject(raw: unknown): Project | null {
  if (!isRecord(raw)) return null;
  const id = asId(raw.id);
  const title = asString(raw.title).trim();
  if (id === null || !title) return null;
  return { id, title, notes: asString(raw.notes), areaId: asId(raw.areaId) };
}

function parseArea(raw: unknown): Area | null {
  if (!isRecord(raw)) return null;
  const id = asId(raw.id);
  const title = asString(raw.title).trim();
  if (id === null || !title) return null;
  return { id, title };
}

function parsePost(raw: unknown): BlogPost | null {
  if (!isRecord(raw)) return null;
  const id = asId(raw.id);
  const title = asString(raw.title).trim();
  if (id === null || !title) return null;
  return {
    id,
    title,
    body: asString(raw.body),
    createdAt: asDate(raw.createdAt) ?? '1970-01-01',
  };
}

function parseList<T>(value: unknown, parse: (raw: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  return value.map(parse).filter((x): x is T => x !== null);
}

function nextId(stored: unknown, ids: number[]): number {
  const max = ids.reduce((m, id) => Math.max(m, id), 0);
  return Math.max(asId(stored) ?? 1, max + 1);
}

/** Validates arbitrary parsed JSON into an AppState, or null if unusable. */
export function parseState(data: unknown): AppState | null {
  if (!isRecord(data) || data.version !== STORAGE_VERSION) return null;
  const areas = parseList(data.areas, parseArea);
  const areaIds = new Set(areas.map((a) => a.id));
  const projects = parseList(data.projects, parseProject).map((p) =>
    p.areaId !== null && !areaIds.has(p.areaId) ? { ...p, areaId: null } : p,
  );
  const projectIds = new Set(projects.map((p) => p.id));
  const todos = parseList(data.todos, parseTodo).map((t) =>
    t.projectId !== null && !projectIds.has(t.projectId) ? { ...t, projectId: null } : t,
  );
  // Saved before blog posts existed: `posts` is missing and parses as [].
  const posts = parseList(data.posts, parsePost);
  return {
    version: STORAGE_VERSION,
    todos,
    projects,
    areas,
    posts,
    nextTodoId: nextId(data.nextTodoId, todos.map((t) => t.id)),
    nextProjectId: nextId(data.nextProjectId, projects.map((p) => p.id)),
    nextAreaId: nextId(data.nextAreaId, areas.map((a) => a.id)),
    nextChecklistId: nextId(
      data.nextChecklistId,
      todos.flatMap((t) => t.checklist.map((i) => i.id)),
    ),
    nextPostId: nextId(data.nextPostId, posts.map((p) => p.id)),
  };
}

/** Reads saved state; falls back to an empty state if missing, corrupt or a different version. */
export function loadState(storage: Storage | undefined = globalThis.localStorage): AppState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return parseState(JSON.parse(raw)) ?? emptyState();
  } catch {
    return emptyState();
  }
}

/** Saves state; storage errors (quota, private mode) are ignored. */
export function saveState(state: AppState, storage: Storage | undefined = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Nothing useful to do; the app keeps working in memory.
  }
}
