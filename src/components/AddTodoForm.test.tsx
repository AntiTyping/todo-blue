import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddTodoForm from './AddTodoForm';

function setup() {
  const onAdd = vi.fn();
  const user = userEvent.setup();
  render(<AddTodoForm onAdd={onAdd} />);
  const input = screen.getByLabelText('New todo');
  const button = screen.getByRole('button', { name: 'Add' });
  return { onAdd, user, input, button };
}

describe('AddTodoForm', () => {
  it('calls onAdd with the text and clears the input when Add is clicked', async () => {
    const { onAdd, user, input, button } = setup();

    await user.type(input, 'Buy milk');
    await user.click(button);

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith('Buy milk');
    expect(input).toHaveValue('');
  });

  it('submits when Enter is pressed in the input', async () => {
    const { onAdd, user, input } = setup();

    await user.type(input, 'Buy milk{Enter}');

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith('Buy milk');
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('trims surrounding whitespace', async () => {
    const { onAdd, user, input, button } = setup();

    await user.type(input, '  Buy milk  ');
    await user.click(button);

    expect(onAdd).toHaveBeenCalledWith('Buy milk');
  });

  it('does not call onAdd for empty input', async () => {
    const { onAdd, user, button } = setup();

    await user.click(button);

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('uses the given placeholder', () => {
    render(<AddTodoForm onAdd={vi.fn()} placeholder="New To-Do in Today" />);
    expect(screen.getByPlaceholderText('New To-Do in Today')).toHaveAttribute('id', 'new-todo');
  });

  it('does not call onAdd for whitespace-only input', async () => {
    const { onAdd, user, input } = setup();

    await user.type(input, '   {Enter}');

    expect(onAdd).not.toHaveBeenCalled();
  });
});
