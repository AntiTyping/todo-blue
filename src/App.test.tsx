import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

function setup() {
  const user = userEvent.setup();
  render(<App />);
  const input = screen.getByRole('textbox', { name: 'New todo' });
  const addButton = screen.getByRole('button', { name: 'Add' });
  return { user, input, addButton };
}

function listItemTexts() {
  const list = screen.getByRole('list', { name: 'Todo list' });
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.textContent);
}

describe('App: adding todos', () => {
  it('shows an empty state and no list initially', () => {
    setup();

    expect(screen.getByText('No todos yet')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Todo list' })).not.toBeInTheDocument();
  });

  it('adds a todo when clicking Add, clears the input and keeps focus', async () => {
    const { user, input, addButton } = setup();

    await user.type(input, 'Buy milk');
    await user.click(addButton);

    expect(listItemTexts()).toEqual(['Buy milk']);
    expect(screen.queryByText('No todos yet')).not.toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('adds a todo when pressing Enter', async () => {
    const { user, input } = setup();

    await user.type(input, 'Walk dog{Enter}');

    expect(listItemTexts()).toEqual(['Walk dog']);
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('appends new todos in order', async () => {
    const { user, input } = setup();

    await user.type(input, 'A{Enter}');
    await user.type(input, 'B{Enter}');

    expect(listItemTexts()).toEqual(['A', 'B']);
  });

  it.each([
    ['empty', ''],
    ['whitespace-only', '   '],
  ])('ignores %s input', async (_label, text) => {
    const { user, input, addButton } = setup();

    if (text) await user.type(input, text);
    await user.click(addButton);

    expect(screen.getByText('No todos yet')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Todo list' })).not.toBeInTheDocument();
  });

  it('trims the title before displaying it', async () => {
    const { user, input } = setup();

    await user.type(input, '  Buy milk  {Enter}');

    expect(listItemTexts()).toEqual(['Buy milk']);
  });

  it('renders HTML-like text literally', async () => {
    const { user, input } = setup();

    await user.type(input, '<b>x</b>{Enter}');

    const list = screen.getByRole('list', { name: 'Todo list' });
    expect(within(list).getByText('<b>x</b>')).toBeInTheDocument();
    expect(list.querySelector('b')).toBeNull();
  });
});
