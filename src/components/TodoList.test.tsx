import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TodoList from './TodoList';
import { makeTodo } from '../store';
import type { Project, Todo } from '../types';

const T = '2026-12-16';

const todos: Todo[] = [
  makeTodo({ id: 1, text: 'Buy milk', completed: false, tags: [] }),
  makeTodo({ id: 2, text: 'Walk the dog', completed: true, tags: [] }),
];

const projects: Project[] = [{ id: 9, title: 'Errands', notes: '', areaId: null }];

function setup(items: Todo[] = todos, extra: Partial<Parameters<typeof TodoList>[0]> = {}) {
  const onToggle = vi.fn();
  const onExpand = vi.fn();
  const user = userEvent.setup();
  render(
    <TodoList
      todos={items}
      today={T}
      onToggle={onToggle}
      onExpand={onExpand}
      projects={projects}
      {...extra}
    />,
  );
  return { onToggle, onExpand, user };
}

function row(text: string) {
  return screen.getByRole('checkbox', { name: text }).closest('li')!;
}

describe('TodoList', () => {
  it('renders the empty state and no checkboxes when there are no todos', () => {
    setup([]);

    expect(screen.getByText('No todos yet.')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('renders a custom empty text and list name', () => {
    setup([], { emptyText: 'Nothing here.' });
    expect(screen.getByText('Nothing here.')).toBeInTheDocument();
  });

  it('renders one checkbox per todo, named by its text and reflecting completed', () => {
    setup();

    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Walk the dog' })).toBeChecked();
  });

  it('adds the completed modifier class only to completed items', () => {
    setup();

    const [first, second] = screen.getAllByRole('listitem');
    expect(first).toHaveClass('todo-list__item');
    expect(first).not.toHaveClass('todo-list__item--completed');
    expect(second).toHaveClass('todo-list__item', 'todo-list__item--completed');
  });

  it('calls onToggle with the todo id when the checkbox is clicked', async () => {
    const { onToggle, user } = setup();

    await user.click(screen.getByRole('checkbox', { name: 'Buy milk' }));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith(1);
  });

  it('calls onToggle when the label text is clicked', async () => {
    const { onToggle, user } = setup();

    await user.click(screen.getByText('Walk the dog'));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith(2);
  });

  it('renders tag chips outside the label, keeping the checkbox name unchanged', () => {
    setup([makeTodo({ id: 1, text: 'Buy milk', tags: ['work'] })]);

    expect(within(row('Buy milk')).getByText('work')).toHaveClass('todo-meta__tag');
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).toBeInTheDocument();
  });

  describe('metadata', () => {
    it('shows a deadline flag, marked overdue when past', () => {
      setup([
        makeTodo({ id: 1, text: 'Soon', deadline: '2026-12-17' }),
        makeTodo({ id: 2, text: 'Late', deadline: '2026-12-14' }),
      ]);

      const soon = within(row('Soon')).getByText(/Due Tomorrow/);
      expect(soon).toHaveClass('todo-meta__deadline');
      expect(soon).not.toHaveClass('todo-meta__deadline--overdue');
      expect(within(row('Late')).getByText(/Overdue Dec 14/)).toHaveClass(
        'todo-meta__deadline--overdue',
      );
    });

    it('shows checklist progress and a notes indicator', () => {
      setup([
        makeTodo({
          id: 1,
          text: 'Pack',
          notes: 'Remember chargers',
          checklist: [
            { id: 1, text: 'a', completed: true },
            { id: 2, text: 'b', completed: false },
            { id: 3, text: 'c', completed: false },
          ],
        }),
      ]);

      expect(within(row('Pack')).getByText('1/3', { exact: false })).toHaveClass(
        'todo-meta__checklist',
      );
      expect(within(row('Pack')).getByRole('img', { name: 'Has notes' })).toBeInTheDocument();
    });

    it('shows the project name unless hidden', () => {
      const items = [makeTodo({ id: 1, text: 'Buy milk', projectId: 9 })];
      const { unmount } = render(
        <TodoList todos={items} today={T} onToggle={vi.fn()} projects={projects} />,
      );
      expect(within(row('Buy milk')).getByText('Errands')).toHaveClass('todo-meta__project');
      unmount();

      setup(items, { showProject: false });
      expect(screen.queryByText('Errands')).not.toBeInTheDocument();
    });

    it('shows the When date when enabled', () => {
      setup([
        makeTodo({ id: 1, text: 'A', when: '2026-12-18' }),
        makeTodo({ id: 2, text: 'B', when: T, evening: true }),
        makeTodo({ id: 3, text: 'C', when: 'someday' }),
      ]);

      expect(within(row('A')).getByText('Friday')).toHaveClass('todo-meta__when');
      expect(within(row('B')).getByText(/This Evening/)).toBeInTheDocument();
      expect(within(row('C')).getByText(/Someday/)).toBeInTheDocument();
    });

    it('renders no metadata line for a plain todo', () => {
      setup([makeTodo({ id: 1, text: 'Plain' })]);
      expect(row('Plain').querySelector('.todo-meta')).toBeNull();
    });
  });

  describe('details', () => {
    it('calls onExpand with the id from the disclosure button', async () => {
      const { onExpand, user } = setup();
      const button = screen.getByRole('button', { name: 'Open details for Buy milk' });
      expect(button).toHaveAttribute('aria-expanded', 'false');

      await user.click(button);

      expect(onExpand).toHaveBeenCalledWith(1);
    });

    it('collapses an expanded row', async () => {
      const { onExpand, user } = setup(todos, { expandedId: 1 });
      const button = screen.getByRole('button', { name: 'Open details for Buy milk' });
      expect(button).toHaveAttribute('aria-expanded', 'true');

      await user.click(button);

      expect(onExpand).toHaveBeenCalledWith(null);
    });

    it('omits the disclosure button without onExpand', () => {
      render(<TodoList todos={todos} onToggle={vi.fn()} />);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
