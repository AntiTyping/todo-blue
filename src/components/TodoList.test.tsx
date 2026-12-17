import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TodoList from './TodoList';
import { makeTodo } from '../store';
import type { Todo } from '../types';

const todos: Todo[] = [
  makeTodo({ id: 1, text: 'Buy milk', completed: false, tags: [] }),
  makeTodo({ id: 2, text: 'Walk the dog', completed: true, tags: [] }),
];

function setup(items: Todo[] = todos) {
  const onToggle = vi.fn();
  const onAddTag = vi.fn();
  const onRemoveTag = vi.fn();
  const user = userEvent.setup();
  render(
    <TodoList todos={items} onToggle={onToggle} onAddTag={onAddTag} onRemoveTag={onRemoveTag} />,
  );
  return { onToggle, onAddTag, onRemoveTag, user };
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

  it('renders tag chips outside the label, keeping the checkbox name unchanged', () => {
    setup([makeTodo({ id: 1, text: 'Buy milk', completed: false, tags: ['work'] })]);

    const tagList = screen.getByRole('list', { name: 'Tags for Buy milk' });
    expect(within(tagList).getByRole('listitem')).toHaveTextContent('work');
    expect(screen.getByRole('checkbox', { name: 'Buy milk' })).toBeInTheDocument();
  });

  it('calls onAddTag with the todo id and raw value', async () => {
    const { onAddTag, onToggle, user } = setup();

    await user.type(screen.getByRole('textbox', { name: 'Add tag to Buy milk' }), 'urgent{Enter}');

    expect(onAddTag).toHaveBeenCalledTimes(1);
    expect(onAddTag).toHaveBeenCalledWith(1, 'urgent');
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('calls onRemoveTag with the todo id and tag', async () => {
    const { onRemoveTag, user } = setup([
      makeTodo({ id: 1, text: 'Buy milk', completed: false, tags: ['work'] }),
    ]);

    await user.click(screen.getByRole('button', { name: 'Remove tag work from Buy milk' }));

    expect(onRemoveTag).toHaveBeenCalledTimes(1);
    expect(onRemoveTag).toHaveBeenCalledWith(1, 'work');
  });
});
