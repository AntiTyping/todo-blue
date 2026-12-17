import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TodoList from './TodoList';
import type { Todo } from '../types';

const todos: Todo[] = [
  { id: 1, text: 'Buy milk', completed: false, tags: [] },
  { id: 2, text: 'Walk the dog', completed: true, tags: [] },
];

function setup(items: Todo[] = todos) {
  const onToggle = vi.fn();
  const user = userEvent.setup();
  render(<TodoList todos={items} onToggle={onToggle} />);
  return { onToggle, user };
}

describe('TodoList', () => {
  it('renders the empty state and no checkboxes when there are no todos', () => {
    setup([]);

    expect(screen.getByText('No todos yet.')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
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
});
