import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChecklistEditor from './ChecklistEditor';
import type { ChecklistItem } from '../types';

function setup(items: ChecklistItem[] = []) {
  const onAdd = vi.fn();
  const onToggle = vi.fn();
  const onRemove = vi.fn();
  const user = userEvent.setup();
  render(
    <ChecklistEditor
      todoText="Pack"
      items={items}
      onAdd={onAdd}
      onToggle={onToggle}
      onRemove={onRemove}
    />,
  );
  return { onAdd, onToggle, onRemove, user };
}

const items: ChecklistItem[] = [
  { id: 1, text: 'Socks', completed: true },
  { id: 2, text: 'Charger', completed: false },
];

describe('ChecklistEditor', () => {
  it('renders no list when empty', () => {
    setup();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('renders each item as a checkbox', () => {
    setup(items);
    const list = screen.getByRole('list', { name: 'Checklist for Pack' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('checkbox', { name: 'Socks' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Charger' })).not.toBeChecked();
  });

  it('adds a trimmed item on Enter and clears the input', async () => {
    const { onAdd, user } = setup();
    const input = screen.getByRole('textbox', { name: 'Add checklist item to Pack' });

    await user.type(input, '  Passport  {Enter}');

    expect(onAdd).toHaveBeenCalledWith('Passport');
    expect(input).toHaveValue('');
  });

  it('ignores blank input', async () => {
    const { onAdd, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Add checklist item to Pack' }));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('toggles an item', async () => {
    const { onToggle, user } = setup(items);
    await user.click(screen.getByRole('checkbox', { name: 'Charger' }));
    expect(onToggle).toHaveBeenCalledWith(2);
  });

  it('removes an item', async () => {
    const { onRemove, user } = setup(items);
    await user.click(screen.getByRole('button', { name: 'Remove Socks from checklist' }));
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});
