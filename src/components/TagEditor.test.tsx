import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TagEditor from './TagEditor';

function setup(tags: string[] = []) {
  const onAdd = vi.fn();
  const onRemove = vi.fn();
  const user = userEvent.setup();
  render(<TagEditor todoText="Buy milk" tags={tags} onAdd={onAdd} onRemove={onRemove} />);
  const input = screen.getByRole('textbox', { name: 'Add tag to Buy milk' });
  const button = screen.getByRole('button', { name: 'Add tag to Buy milk' });
  return { onAdd, onRemove, user, input, button };
}

describe('TagEditor', () => {
  it('renders no tag list when there are no tags', () => {
    setup();

    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('renders one chip per tag inside the named tag list', () => {
    setup(['work', 'urgent']);

    const list = screen.getByRole('list', { name: 'Tags for Buy milk' });
    const chips = within(list).getAllByRole('listitem');
    expect(chips).toHaveLength(2);
    expect(chips[0]).toHaveTextContent('work');
    expect(chips[1]).toHaveTextContent('urgent');
  });

  it('calls onAdd with the value and clears the input when Add tag is clicked', async () => {
    const { onAdd, user, input, button } = setup();

    await user.type(input, 'Work');
    await user.click(button);

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith('Work');
    expect(input).toHaveValue('');
  });

  it('submits when Enter is pressed in the input', async () => {
    const { onAdd, user, input } = setup();

    await user.type(input, '#work{Enter}');

    expect(onAdd).toHaveBeenCalledWith('#work');
    expect(input).toHaveValue('');
  });

  it('does not call onAdd for empty or whitespace-only input', async () => {
    const { onAdd, user, input, button } = setup();

    await user.click(button);
    await user.type(input, '   {Enter}');

    expect(onAdd).not.toHaveBeenCalled();
  });

  it('calls onRemove with the tag when its remove button is clicked', async () => {
    const { onRemove, user } = setup(['work', 'urgent']);

    await user.click(screen.getByRole('button', { name: 'Remove tag work from Buy milk' }));

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith('work');
  });
});
