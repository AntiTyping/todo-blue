import { render, screen, within } from '@testing-library/react';
import TodoList from './TodoList';
import type { Todo } from '../types';

describe('TodoList', () => {
  it('renders the empty state and no list when there are no todos', () => {
    render(<TodoList todos={[]} />);

    const empty = screen.getByText('No todos yet.');
    expect(empty).toBeInTheDocument();
    expect(empty).toHaveClass('empty-state');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders todos as list items in order', () => {
    const todos: Todo[] = [
      { id: 1, text: 'Buy milk', completed: false },
      { id: 2, text: 'Walk the dog', completed: false },
    ];
    render(<TodoList todos={todos} />);

    const list = screen.getByRole('list', { name: 'Todos' });
    expect(list).toHaveClass('todo-list');

    const items = within(list).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(['Buy milk', 'Walk the dog']);
    items.forEach((li) => expect(li).toHaveClass('todo-list__item'));
    expect(screen.queryByText('No todos yet.')).not.toBeInTheDocument();
  });
});
