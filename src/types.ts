export interface ChecklistItem {
  id: number;
  text: string;
  completed: boolean;
}

/**
 * When a to-do is scheduled: a local `YYYY-MM-DD` date, `'someday'`, or `null`
 * (unscheduled: Inbox if it has no project, Anytime if it does).
 */
export type When = string | 'someday' | null;

export interface Todo {
  id: number;
  text: string;
  completed: boolean;
  tags: string[];
  notes: string;
  checklist: ChecklistItem[];
  when: When;
  /** Only meaningful when `when` is a date: shows under "This Evening" in Today. */
  evening: boolean;
  /** Local `YYYY-MM-DD` deadline, or null. */
  deadline: string | null;
  projectId: number | null;
  /** Local `YYYY-MM-DD` creation date. */
  createdAt: string;
  /** Local `YYYY-MM-DD` completion date, or null while open. */
  completedAt: string | null;
}

export interface Project {
  id: number;
  title: string;
  notes: string;
  areaId: number | null;
}

export interface Area {
  id: number;
  title: string;
}

export type SmartListId = 'inbox' | 'today' | 'upcoming' | 'anytime' | 'someday' | 'logbook';

/** The selected list; mirrored to `location.hash` as `#/<ListId>`. */
export type ListId = SmartListId | `project/${number}`;

export interface AppState {
  version: 1;
  todos: Todo[];
  projects: Project[];
  areas: Area[];
  nextTodoId: number;
  nextProjectId: number;
  nextAreaId: number;
  nextChecklistId: number;
}
