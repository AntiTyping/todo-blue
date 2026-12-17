/*
 * Pure selectors that decide which to-dos appear in each list. `today` is the
 * local `YYYY-MM-DD` date. A to-do completed today stays visible (struck
 * through) in its list until the date changes; after that it shows only in the
 * Logbook.
 */
import { compareISO, isISODate } from './dates';
import type { Todo } from './types';

/** True if the to-do should still be shown in its home list. */
function visible(t: Todo, today: string): boolean {
  return !t.completed || t.completedAt === today;
}

function datedWhen(t: Todo): string | null {
  return isISODate(t.when) ? t.when : null;
}

/** Scheduled for today or earlier, or deadline today or earlier (and not Someday). */
function isTodayItem(t: Todo, today: string): boolean {
  if (t.when === 'someday') return false;
  const when = datedWhen(t);
  const scheduled = when !== null && compareISO(when, today) <= 0;
  const due = t.deadline !== null && compareISO(t.deadline, today) <= 0;
  return scheduled || due;
}

/** Overdue deadline (strictly before today). */
export function isOverdue(t: Todo, today: string): boolean {
  return !t.completed && t.deadline !== null && compareISO(t.deadline, today) < 0;
}

export function inbox(todos: Todo[], today: string): Todo[] {
  return todos.filter((t) => t.projectId === null && t.when === null && visible(t, today));
}

export interface TodaySections {
  day: Todo[];
  evening: Todo[];
}

export function todayList(todos: Todo[], today: string): TodaySections {
  const items = todos.filter((t) => isTodayItem(t, today) && visible(t, today));
  // Only items scheduled for exactly today go to This Evening; anything carried
  // over from an earlier day (or due by deadline) shows as a day item.
  const isEvening = (t: Todo) => t.evening && t.when === today;
  return { day: items.filter((t) => !isEvening(t)), evening: items.filter(isEvening) };
}

export interface DateGroup {
  date: string;
  todos: Todo[];
}

function groupByDate(todos: Todo[], dateOf: (t: Todo) => string, descending = false): DateGroup[] {
  const groups = new Map<string, Todo[]>();
  for (const t of todos) {
    const date = dateOf(t);
    const group = groups.get(date);
    if (group) group.push(t);
    else groups.set(date, [t]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (descending ? compareISO(b, a) : compareISO(a, b)))
    .map(([date, items]) => ({ date, todos: items }));
}

/** The date an upcoming to-do is listed under, or null if it isn't upcoming. */
function upcomingDate(t: Todo, today: string): string | null {
  if (t.completed || t.when === 'someday') return null;
  const when = datedWhen(t);
  if (when !== null) return compareISO(when, today) > 0 ? when : null;
  if (t.deadline !== null && compareISO(t.deadline, today) > 0) return t.deadline;
  return null;
}

export function upcoming(todos: Todo[], today: string): DateGroup[] {
  return groupByDate(
    todos.filter((t) => upcomingDate(t, today) !== null),
    (t) => upcomingDate(t, today)!,
  );
}

export function anytime(todos: Todo[], today: string): Todo[] {
  return todos.filter((t) => {
    if (t.when === 'someday') return false;
    const when = datedWhen(t);
    if (when !== null && compareISO(when, today) > 0) return false;
    return (t.projectId !== null || t.when !== null) && visible(t, today);
  });
}

export function someday(todos: Todo[]): Todo[] {
  return todos.filter((t) => t.when === 'someday' && !t.completed);
}

export function logbook(todos: Todo[]): Todo[] {
  return todos
    .filter((t) => t.completed)
    .sort((a, b) => compareISO(b.completedAt ?? '', a.completedAt ?? '') || b.id - a.id);
}

export function logbookGroups(todos: Todo[]): DateGroup[] {
  return groupByDate(logbook(todos), (t) => t.completedAt ?? '1970-01-01', true);
}

/** A project's to-dos: open ones first, then those completed today. */
export function projectTodos(todos: Todo[], projectId: number, today: string): Todo[] {
  const mine = todos.filter((t) => t.projectId === projectId && visible(t, today));
  return [...mine.filter((t) => !t.completed), ...mine.filter((t) => t.completed)];
}

export interface ProjectProgress {
  done: number;
  total: number;
}

/** Progress over every to-do in the project, including logged ones. */
export function projectProgress(todos: Todo[], projectId: number): ProjectProgress {
  const mine = todos.filter((t) => t.projectId === projectId);
  return { done: mine.filter((t) => t.completed).length, total: mine.length };
}

export interface Counts {
  inbox: number;
  today: number;
  /** Open Today items whose deadline is today or overdue. */
  todayDue: number;
  upcoming: number;
  anytime: number;
  someday: number;
  projects: Record<number, number>;
}

export function counts(todos: Todo[], today: string): Counts {
  const open = todos.filter((t) => !t.completed);
  const { day, evening } = todayList(open, today);
  const todayItems = [...day, ...evening];
  const projects: Record<number, number> = {};
  for (const t of open) {
    if (t.projectId !== null) projects[t.projectId] = (projects[t.projectId] ?? 0) + 1;
  }
  return {
    inbox: inbox(open, today).length,
    today: todayItems.length,
    todayDue: todayItems.filter((t) => t.deadline !== null && compareISO(t.deadline, today) <= 0)
      .length,
    upcoming: upcoming(open, today).reduce((n, g) => n + g.todos.length, 0),
    anytime: anytime(open, today).length,
    someday: someday(open).length,
    projects,
  };
}

/** Case-insensitive match on title, notes and checklist items, across all to-dos. */
export function search(todos: Todo[], query: string): Todo[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return todos.filter(
    (t) =>
      t.text.toLowerCase().includes(q) ||
      t.notes.toLowerCase().includes(q) ||
      t.checklist.some((i) => i.text.toLowerCase().includes(q)),
  );
}

export function filterByTag(todos: Todo[], tag: string | null): Todo[] {
  return tag === null ? todos : todos.filter((t) => t.tags.includes(tag));
}

/** Distinct tags across the given to-dos, in first-seen order. */
export function tagsIn(todos: Todo[]): string[] {
  return [...new Set(todos.flatMap((t) => t.tags))];
}
