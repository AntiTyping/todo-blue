import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TodoDetail, { type TodoActions } from './TodoDetail';
import { makeTodo } from '../store';
import type { Area, Project, Todo } from '../types';

const T = '2026-12-16';

const areas: Area[] = [{ id: 1, title: 'Work' }];
const projects: Project[] = [
  { id: 1, title: 'Groceries', notes: '', areaId: null },
  { id: 2, title: 'Launch', notes: '', areaId: 1 },
];

function setup(partial: Partial<Todo> = {}) {
  const actions: TodoActions = {
    onUpdate: vi.fn(),
    onDelete: vi.fn(),
    onAddTag: vi.fn(),
    onRemoveTag: vi.fn(),
    onAddChecklistItem: vi.fn(),
    onToggleChecklistItem: vi.fn(),
    onRemoveChecklistItem: vi.fn(),
  };
  const onClose = vi.fn();
  const user = userEvent.setup();
  const todo = makeTodo({ id: 5, text: 'Buy milk', ...partial });
  render(
    <TodoDetail
      todo={todo}
      today={T}
      projects={projects}
      areas={areas}
      actions={actions}
      onClose={onClose}
    />,
  );
  return { actions, onClose, user };
}

describe('TodoDetail', () => {
  it('updates the title on Enter, ignoring a blank title', async () => {
    const { actions, user } = setup();
    const title = screen.getByLabelText('Title for Buy milk');

    await user.clear(title);
    await user.type(title, 'Buy oat milk{Enter}');
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { text: 'Buy oat milk' });

    vi.mocked(actions.onUpdate).mockClear();
    await user.clear(title);
    await user.tab();
    expect(actions.onUpdate).not.toHaveBeenCalled();
    expect(title).toHaveValue('Buy milk');
  });

  it('updates notes on blur', async () => {
    const { actions, user } = setup();
    await user.type(screen.getByLabelText('Notes for Buy milk'), 'Semi-skimmed');
    await user.tab();
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { notes: 'Semi-skimmed' });
  });

  it.each([
    ['Today', { when: T, evening: false }],
    ['This Evening', { when: T, evening: true }],
    ['Someday', { when: 'someday', evening: false }],
  ])('the %s button schedules the to-do', async (name, changes) => {
    const { actions, user } = setup();
    await user.click(screen.getByRole('button', { name }));
    expect(actions.onUpdate).toHaveBeenCalledWith(5, changes);
  });

  it('marks the active When button as pressed and offers Clear', async () => {
    const { actions, user } = setup({ when: T, evening: true });
    expect(screen.getByRole('button', { name: 'This Evening' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Clear when' }));
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { when: null, evening: false });
  });

  it('sets When from the date input', () => {
    const { actions } = setup();
    fireEvent.change(screen.getByLabelText('When for Buy milk'), {
      target: { value: '2026-12-20' },
    });
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { when: '2026-12-20', evening: false });
  });

  it('sets and clears the deadline', async () => {
    const { actions, user } = setup({ deadline: '2026-12-18' });
    const input = screen.getByLabelText('Deadline for Buy milk');
    expect(input).toHaveValue('2026-12-18');

    fireEvent.change(input, { target: { value: '2026-12-24' } });
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { deadline: '2026-12-24' });

    await user.click(screen.getByRole('button', { name: 'Clear deadline' }));
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { deadline: null });
  });

  it('moves the to-do to a project, grouped by area', async () => {
    const { actions, user } = setup({ projectId: 1 });
    const select = screen.getByRole('combobox', { name: 'Project for Buy milk' });
    expect(select).toHaveValue('1');
    expect(screen.getByRole('group', { name: 'Work' })).toContainElement(
      screen.getByRole('option', { name: 'Launch' }),
    );

    await user.selectOptions(select, 'Launch');
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { projectId: 2 });

    await user.selectOptions(select, 'No project');
    expect(actions.onUpdate).toHaveBeenCalledWith(5, { projectId: null });
  });

  it('wires tags and checklist to the to-do id', async () => {
    const { actions, user } = setup({
      tags: ['work'],
      checklist: [{ id: 3, text: 'Check fridge', completed: false }],
    });

    await user.type(screen.getByRole('textbox', { name: 'Add tag to Buy milk' }), 'home{Enter}');
    expect(actions.onAddTag).toHaveBeenCalledWith(5, 'home');

    await user.click(screen.getByRole('button', { name: 'Remove tag work from Buy milk' }));
    expect(actions.onRemoveTag).toHaveBeenCalledWith(5, 'work');

    await user.click(screen.getByRole('checkbox', { name: 'Check fridge' }));
    expect(actions.onToggleChecklistItem).toHaveBeenCalledWith(5, 3);
  });

  it('deletes the to-do', async () => {
    const { actions, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Delete Buy milk' }));
    expect(actions.onDelete).toHaveBeenCalledWith(5);
  });

  it('closes on Escape, saving pending edits', async () => {
    const { actions, onClose, user } = setup();
    await user.type(screen.getByLabelText('Notes for Buy milk'), 'Two');
    await user.keyboard('{Escape}');

    expect(actions.onUpdate).toHaveBeenCalledWith(5, { notes: 'Two' });
    expect(onClose).toHaveBeenCalled();
  });
});
