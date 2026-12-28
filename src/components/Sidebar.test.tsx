import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Sidebar from './Sidebar';
import { makeTodo } from '../store';
import type { Area, ListId, Project, Todo } from '../types';

const T = '2026-12-16';

const todos: Todo[] = [
  makeTodo({ id: 1, text: 'a' }),
  makeTodo({ id: 2, text: 'b' }),
  makeTodo({ id: 3, text: 'c', when: T }),
  makeTodo({ id: 4, text: 'd', deadline: '2026-12-15', projectId: 1 }),
  makeTodo({ id: 5, text: 'e', projectId: 1, completed: true, completedAt: T }),
];
const projects: Project[] = [
  { id: 1, title: 'Launch', notes: '', areaId: null },
  { id: 2, title: 'Garden', notes: '', areaId: 1 },
];
const areas: Area[] = [{ id: 1, title: 'Home' }];

function setup(selected: ListId = 'inbox', extra: { areas?: Area[] } = {}) {
  const props = {
    onSelect: vi.fn(),
    onQuery: vi.fn(),
    onAddProject: vi.fn(),
    onAddArea: vi.fn(),
    onDeleteArea: vi.fn(),
  };
  const user = userEvent.setup();
  render(
    <Sidebar
      todos={todos}
      projects={projects}
      areas={extra.areas ?? areas}
      today={T}
      selected={selected}
      query=""
      {...props}
    />,
  );
  return { ...props, user };
}

function nav() {
  return within(screen.getByRole('navigation', { name: 'Lists' }));
}

describe('Sidebar', () => {
  it('renders the smart lists with counts', () => {
    setup();
    expect(nav().getByRole('link', { name: 'Inbox 2' })).toHaveAttribute('href', '#/inbox');
    expect(nav().getByRole('link', { name: 'Today 1 2' })).toHaveAttribute('href', '#/today');
    for (const name of ['Upcoming', 'Anytime', 'Someday', 'Logbook']) {
      expect(nav().getByRole('link', { name })).toBeInTheDocument();
    }
    expect(screen.getByTitle('1 due or overdue')).toHaveClass('sidebar__count--due');
  });

  it('marks the selected list with aria-current', () => {
    setup('project/1');
    expect(nav().getByRole('link', { name: 'Launch 1' })).toHaveAttribute('aria-current', 'page');
    expect(nav().getByRole('link', { name: 'Inbox 2' })).not.toHaveAttribute('aria-current');
  });

  it('lists projects under their area', () => {
    setup();
    const area = screen.getByText('Home').closest('.sidebar__area') as HTMLElement;
    expect(within(area).getByRole('link', { name: 'Garden' })).toHaveAttribute(
      'href',
      '#/project/2',
    );
  });

  it('has a Blog group with a New post link', async () => {
    const { onSelect, user } = setup();
    const link = nav().getByRole('link', { name: 'New post' });
    expect(link).toHaveAttribute('href', '#/blog/new');
    expect(link).not.toHaveAttribute('aria-current');
    expect(link.closest('.sidebar__blog')).toHaveTextContent(/^Blog/);

    await user.click(link);
    expect(onSelect).toHaveBeenCalledWith('blog/new');
  });

  it('marks New post as current while the form is open', () => {
    setup('blog/new');
    expect(nav().getByRole('link', { name: 'New post' })).toHaveAttribute('aria-current', 'page');
  });

  it('calls onSelect when a list is clicked', async () => {
    const { onSelect, user } = setup();
    await user.click(nav().getByRole('link', { name: 'Upcoming' }));
    expect(onSelect).toHaveBeenCalledWith('upcoming');
  });

  it('creates a project, optionally in an area', async () => {
    const { onAddProject, user } = setup();
    await user.click(screen.getByRole('button', { name: 'New Project' }));
    await user.type(screen.getByLabelText('New project name'), 'Trip');
    await user.selectOptions(screen.getByLabelText('Area for new project'), 'Home');
    await user.click(screen.getByRole('button', { name: 'Create project' }));

    expect(onAddProject).toHaveBeenCalledWith('Trip', 1);
    expect(screen.queryByLabelText('New project name')).not.toBeInTheDocument();
  });

  it('creates a project with Enter when there are no areas', async () => {
    const { onAddProject, user } = setup('inbox', { areas: [] });
    await user.click(screen.getByRole('button', { name: 'New Project' }));
    expect(screen.queryByLabelText('Area for new project')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('New project name'), 'Trip{Enter}');
    expect(onAddProject).toHaveBeenCalledWith('Trip', null);
  });

  it('creates an area and cancels with Escape', async () => {
    const { onAddArea, user } = setup();
    await user.click(screen.getByRole('button', { name: 'New Area' }));
    await user.type(screen.getByLabelText('New area name'), 'Work{Enter}');
    expect(onAddArea).toHaveBeenCalledWith('Work');

    await user.click(screen.getByRole('button', { name: 'New Area' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByLabelText('New area name')).not.toBeInTheDocument();
  });

  it('deletes an area', async () => {
    const { onDeleteArea, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Delete area Home' }));
    expect(onDeleteArea).toHaveBeenCalledWith(1);
  });

  it('calls onQuery as Quick Find is typed in', async () => {
    const { onQuery, user } = setup();
    await user.type(screen.getByRole('searchbox', { name: 'Quick find' }), 'm');
    expect(onQuery).toHaveBeenCalledWith('m');
  });
});
