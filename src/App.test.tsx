import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

describe('App', () => {
  it('renders the app heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /todo-blue/i })).toBeInTheDocument();
  });

  it('shows the empty-state message on first render', () => {
    render(<App />);
    expect(screen.getByText('No todos yet.')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('adds a todo to the list and hides the empty-state message', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('New todo'), 'Buy milk');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getByRole('listitem')).toHaveTextContent('Buy milk');
    expect(screen.queryByText('No todos yet.')).not.toBeInTheDocument();
  });

  it('shows multiple todos in the order they were added', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText('New todo');

    await user.type(input, 'Buy milk{Enter}');
    await user.type(input, 'Walk the dog{Enter}');

    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toEqual(['Buy milk', 'Walk the dog']);
  });

  it('does not add a todo for blank input', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('New todo'), '   ');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.getByText('No todos yet.')).toBeInTheDocument();
  });

  it('marks a todo as completed and back', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText('New todo');

    await user.type(input, 'Buy milk{Enter}');
    await user.type(input, 'Walk the dog{Enter}');

    const milk = screen.getByRole('checkbox', { name: 'Buy milk' });
    const dog = screen.getByRole('checkbox', { name: 'Walk the dog' });
    const milkItem = screen.getAllByRole('listitem')[0];

    await user.click(milk);

    expect(milk).toBeChecked();
    expect(milkItem).toHaveClass('todo-list__item--completed');
    expect(dog).not.toBeChecked();

    await user.click(milk);

    expect(milk).not.toBeChecked();
    expect(milkItem).not.toHaveClass('todo-list__item--completed');
  });

  it('renders the styled layout', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('Keep track of what needs doing.')).toBeInTheDocument();
    expect(screen.getByText('No todos yet.')).toHaveClass('todo-list__empty');

    await user.type(screen.getByLabelText('New todo'), 'Buy milk{Enter}');

    expect(screen.getByRole('list', { name: 'Todos' })).toHaveClass('todo-list');
    for (const item of screen.getAllByRole('listitem')) {
      expect(item).toHaveClass('todo-list__item');
    }
  });
});
