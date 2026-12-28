import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { loadState, STORAGE_KEY } from './store';

// Wednesday 16 December 2026, local time.
const now = () => new Date(2026, 11, 16, 9, 30);
const nextDay = () => new Date(2026, 11, 17, 9, 30);

type User = ReturnType<typeof userEvent.setup>;

async function addTodos(user: User, ...texts: string[]) {
  const input = screen.getByLabelText('New todo');
  for (const text of texts) {
    await user.type(input, `${text}{Enter}`);
  }
}

async function openDetails(user: User, todoText: string) {
  await user.click(screen.getByRole('button', { name: `Open details for ${todoText}` }));
}

async function goTo(user: User, list: string | RegExp) {
  const name = typeof list === 'string' ? new RegExp(`^${list}`) : list;
  await user.click(within(screen.getByRole('navigation', { name: 'Lists' })).getByRole('link', { name }));
}

function heading() {
  return screen.getByRole('heading', { level: 1 });
}

function todoTexts(listName = 'Todos') {
  const list = screen.queryByRole('list', { name: listName });
  return list
    ? within(list)
        .getAllByRole('checkbox')
        .map((cb) => cb.closest('label')!.textContent)
    : [];
}

describe('App', () => {
  it('shows the selected list as the heading and the app name in the sidebar', () => {
    render(<App now={now} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Inbox' })).toBeInTheDocument();
    expect(screen.getByText('todo-blue')).toHaveClass('sidebar__brand');
    expect(screen.queryByRole('heading', { name: /todo-blue/i })).not.toBeInTheDocument();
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

    const items = screen
      .getAllByRole('checkbox')
      .map((cb) => cb.closest('label')!.textContent);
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
    const { container } = render(<App />);

    expect(container.querySelector('.layout')).toBeInTheDocument();
    expect(container.querySelector('.sidebar')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveClass('main');
    expect(screen.getByText('No todos yet.')).toHaveClass('todo-list__empty');

    await user.type(screen.getByLabelText('New todo'), 'Buy milk{Enter}');

    expect(screen.getByRole('list', { name: 'Todos' })).toHaveClass('todo-list');
    for (const item of screen.getAllByRole('listitem')) {
      expect(item).toHaveClass('todo-list__item');
    }
  });

  describe('tags', () => {
    function tagInput(todoText: string) {
      return screen.getByRole('textbox', { name: `Add tag to ${todoText}` });
    }

    function chips(todoText: string) {
      const list = screen.queryByRole('list', { name: `Tags for ${todoText}` });
      return list ? within(list).getAllByRole('listitem').map((li) => li.firstChild!.textContent) : [];
    }

    it('adds a normalised tag to a todo', async () => {
      const user = userEvent.setup();
      render(<App />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');

      await user.type(tagInput('Buy milk'), '#Work{Enter}');

      expect(chips('Buy milk')).toEqual(['work']);
      expect(tagInput('Buy milk')).toHaveValue('');
    });

    it('ignores a duplicate tag', async () => {
      const user = userEvent.setup();
      render(<App />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');

      await user.type(tagInput('Buy milk'), 'work{Enter}');
      await user.type(tagInput('Buy milk'), ' WORK {Enter}');

      expect(chips('Buy milk')).toEqual(['work']);
    });

    it('keeps tags on the right todo', async () => {
      const user = userEvent.setup();
      render(<App />);
      await addTodos(user, 'Buy milk', 'Walk the dog');

      await openDetails(user, 'Walk the dog');
      await user.type(tagInput('Walk the dog'), 'outside{Enter}');
      await openDetails(user, 'Buy milk');
      await user.type(tagInput('Buy milk'), 'errands{Enter}');

      expect(chips('Buy milk')).toEqual(['errands']);
      await openDetails(user, 'Walk the dog');
      expect(chips('Walk the dog')).toEqual(['outside']);
    });

    it('removes a tag and hides the empty tag list', async () => {
      const user = userEvent.setup();
      render(<App />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');
      await user.type(tagInput('Buy milk'), 'work{Enter}');
      await user.type(tagInput('Buy milk'), 'urgent{Enter}');

      await user.click(screen.getByRole('button', { name: 'Remove tag work from Buy milk' }));
      expect(chips('Buy milk')).toEqual(['urgent']);

      await user.click(screen.getByRole('button', { name: 'Remove tag urgent from Buy milk' }));
      expect(screen.queryByRole('list', { name: 'Tags for Buy milk' })).not.toBeInTheDocument();
    });

    it('keeps tags when the todo is toggled', async () => {
      const user = userEvent.setup();
      render(<App />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');
      await user.type(tagInput('Buy milk'), 'work{Enter}');

      const checkbox = screen.getByRole('checkbox', { name: 'Buy milk' });
      await user.click(checkbox);
      expect(checkbox).toBeChecked();
      expect(chips('Buy milk')).toEqual(['work']);

      await user.click(checkbox);
      expect(checkbox).not.toBeChecked();
      expect(chips('Buy milk')).toEqual(['work']);
    });

    it('shows tag chips on the closed row', async () => {
      const user = userEvent.setup();
      render(<App />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');
      await user.type(tagInput('Buy milk'), 'work{Enter}');
      await openDetails(user, 'Buy milk');

      const row = screen.getByRole('checkbox', { name: 'Buy milk' }).closest('li')!;
      expect(within(row).getByText('work')).toHaveClass('todo-meta__tag');
    });
  });

  describe('lists', () => {
    it('adds to Today, shows the count and keeps it out of the Inbox', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);

      await goTo(user, 'Today');
      expect(heading()).toHaveTextContent('Today');
      await addTodos(user, 'Pay rent');

      expect(todoTexts()).toEqual(['Pay rent']);
      const todayLink = screen.getByRole('link', { name: /^Today/ });
      expect(todayLink).toHaveAccessibleName('Today 1');
      expect(todayLink).toHaveAttribute('aria-current', 'page');

      await goTo(user, 'Inbox');
      expect(screen.getByText('No todos yet.')).toBeInTheDocument();
    });

    it('splits Today into day and This Evening', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await goTo(user, 'Today');
      await addTodos(user, 'Gym', 'Read');
      await openDetails(user, 'Read');
      await user.click(screen.getByRole('button', { name: /This Evening/ }));

      expect(todoTexts()).toEqual(['Gym']);
      expect(screen.getByRole('heading', { name: 'This Evening' })).toBeInTheDocument();
      expect(todoTexts('This Evening')).toEqual(['Read']);
    });

    it('moves a todo to Upcoming under Tomorrow when its When date is set', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');

      fireEvent.change(screen.getByLabelText('When for Buy milk'), {
        target: { value: '2026-12-17' },
      });

      expect(screen.getByText('No todos yet.')).toBeInTheDocument();
      await goTo(user, 'Upcoming');
      expect(screen.getByRole('heading', { level: 2, name: /Tomorrow/ })).toBeInTheDocument();
      expect(todoTexts('Tomorrow')).toEqual(['Buy milk']);
    });

    it('moves a todo to Someday only', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await addTodos(user, 'Learn piano');
      await openDetails(user, 'Learn piano');
      await user.click(screen.getByRole('button', { name: /Someday/ }));

      expect(screen.getByText('No todos yet.')).toBeInTheDocument();
      await goTo(user, 'Someday');
      expect(todoTexts()).toEqual(['Learn piano']);
      for (const list of ['Today', 'Upcoming', 'Anytime']) {
        await goTo(user, list);
        expect(todoTexts()).toEqual([]);
      }
    });

    it('keeps a completed todo in its list until the next day, then only in the Logbook', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<App now={now} />);
      await addTodos(user, 'Buy milk');
      await user.click(screen.getByRole('checkbox', { name: 'Buy milk' }));

      expect(screen.getByRole('listitem')).toHaveClass('todo-list__item--completed');

      rerender(<App now={nextDay} />);
      expect(screen.getByText('No todos yet.')).toBeInTheDocument();

      await goTo(user, 'Logbook');
      expect(screen.getByRole('heading', { level: 2, name: 'Yesterday' })).toBeInTheDocument();
      expect(todoTexts('Completed Yesterday')).toEqual(['Buy milk']);
      expect(screen.queryByLabelText('New todo')).not.toBeInTheDocument();
    });

    it('shows per-view empty states', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await goTo(user, 'Today');
      expect(screen.getByText('Nothing scheduled for today.')).toBeInTheDocument();
      await goTo(user, 'Logbook');
      expect(screen.getByText('Logbook is empty.')).toBeInTheDocument();
    });
  });

  describe('to-do details', () => {
    it('edits the title and notes and shows metadata on the row', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');

      const title = screen.getByLabelText('Title for Buy milk');
      await user.clear(title);
      await user.type(title, 'Buy oat milk{Enter}');
      await user.type(screen.getByLabelText('Notes for Buy oat milk'), 'Two cartons');
      await user.type(
        screen.getByRole('textbox', { name: 'Add checklist item to Buy oat milk' }),
        'Check fridge{Enter}',
      );
      await user.keyboard('{Escape}');

      expect(screen.queryByLabelText('Notes for Buy oat milk')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Open details for Buy oat milk' })).toHaveFocus();
      expect(screen.getByRole('img', { name: 'Has notes' })).toBeInTheDocument();
      expect(screen.getByText('0/1', { exact: false })).toBeInTheDocument();
    });

    it('sets a deadline and flags it on the row', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await addTodos(user, 'File taxes');
      await openDetails(user, 'File taxes');
      fireEvent.change(screen.getByLabelText('Deadline for File taxes'), {
        target: { value: '2026-12-15' },
      });
      await openDetails(user, 'File taxes');

      expect(screen.getByText(/Overdue Yesterday/)).toHaveClass('todo-meta__deadline--overdue');
      // An overdue deadline also shows the to-do in Today, with a due badge.
      await goTo(user, 'Today');
      expect(todoTexts()).toEqual(['File taxes']);
      expect(screen.getByTitle('1 due or overdue')).toBeInTheDocument();
    });

    it('deletes a todo', async () => {
      const user = userEvent.setup();
      render(<App />);
      await addTodos(user, 'Buy milk', 'Walk the dog');
      await openDetails(user, 'Buy milk');
      await user.click(screen.getByRole('button', { name: 'Delete Buy milk' }));

      expect(todoTexts()).toEqual(['Walk the dog']);
    });
  });

  describe('projects and areas', () => {
    it('creates a project, assigns a to-do and tracks progress', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);

      await user.click(screen.getByRole('button', { name: /New Project/ }));
      await user.type(screen.getByLabelText('New project name'), 'Launch{Enter}');
      expect(heading()).toHaveTextContent('Launch');

      await goTo(user, 'Inbox');
      await addTodos(user, 'Write copy');
      await openDetails(user, 'Write copy');
      await user.selectOptions(screen.getByRole('combobox', { name: 'Project for Write copy' }), 'Launch');
      expect(screen.getByText('No todos yet.')).toBeInTheDocument();

      await goTo(user, 'Anytime');
      expect(todoTexts()).toEqual(['Write copy']);
      const row = screen.getByRole('checkbox', { name: 'Write copy' }).closest('li')!;
      expect(within(row).getByText('Launch')).toHaveClass('todo-meta__project');

      await goTo(user, /^Launch/);
      expect(todoTexts()).toEqual(['Write copy']);
      expect(screen.getByRole('img', { name: '0 of 1 done' })).toBeInTheDocument();

      await user.click(screen.getByRole('checkbox', { name: 'Write copy' }));
      expect(screen.getByRole('img', { name: '1 of 1 done' })).toBeInTheDocument();
    });

    it('adds a to-do directly to the selected project', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await user.click(screen.getByRole('button', { name: /New Project/ }));
      await user.type(screen.getByLabelText('New project name'), 'Launch{Enter}');
      await addTodos(user, 'Ship it');

      expect(todoTexts()).toEqual(['Ship it']);
      expect(screen.getByRole('link', { name: /^Launch/ })).toHaveAccessibleName('Launch 1');
    });

    it('deletes a project after confirming and moves its to-dos to the Inbox', async () => {
      const user = userEvent.setup();
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      render(<App now={now} />);
      await user.click(screen.getByRole('button', { name: /New Project/ }));
      await user.type(screen.getByLabelText('New project name'), 'Launch{Enter}');
      await addTodos(user, 'Ship it');

      await user.click(screen.getByText('Project settings'));
      await user.click(screen.getByRole('button', { name: 'Delete project' }));

      expect(confirm).toHaveBeenCalled();
      expect(heading()).toHaveTextContent('Inbox');
      expect(todoTexts()).toEqual(['Ship it']);
      expect(screen.queryByRole('link', { name: /^Launch/ })).not.toBeInTheDocument();
      confirm.mockRestore();
    });

    it('groups projects under an area', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await user.click(screen.getByRole('button', { name: /New Area/ }));
      await user.type(screen.getByLabelText('New area name'), 'Work{Enter}');
      await user.click(screen.getByRole('button', { name: /New Project/ }));
      await user.type(screen.getByLabelText('New project name'), 'Launch');
      await user.selectOptions(screen.getByLabelText('Area for new project'), 'Work');
      await user.click(screen.getByRole('button', { name: 'Create project' }));

      const area = screen
        .getByRole('button', { name: 'Delete area Work' })
        .closest('.sidebar__area') as HTMLElement;
      expect(within(area).getByRole('link', { name: /^Launch/ })).toBeInTheDocument();
    });
  });

  describe('search and filters', () => {
    it('finds a to-do by its notes', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await addTodos(user, 'Call mum', 'Buy milk');
      await openDetails(user, 'Call mum');
      await user.type(screen.getByLabelText('Notes for Call mum'), 'About the holiday');

      await user.type(screen.getByRole('searchbox', { name: 'Quick find' }), 'HOLIDAY');

      expect(heading()).toHaveTextContent('Search results');
      expect(todoTexts('Search results')).toEqual(['Call mum']);

      await user.keyboard('{Escape}');
      expect(heading()).toHaveTextContent('Inbox');
    });

    it('narrows the list with a tag filter', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await addTodos(user, 'Buy milk', 'Write report');
      await openDetails(user, 'Write report');
      await user.type(screen.getByRole('textbox', { name: 'Add tag to Write report' }), 'work{Enter}');
      await openDetails(user, 'Write report');

      const filter = screen.getByRole('group', { name: 'Filter by tag' });
      await user.click(within(filter).getByRole('button', { name: 'work' }));
      expect(todoTexts()).toEqual(['Write report']);

      await user.click(within(filter).getByRole('button', { name: 'work' }));
      expect(todoTexts()).toEqual(['Buy milk', 'Write report']);
    });
  });

  describe('persistence and routing', () => {
    it('keeps to-dos after a reload', async () => {
      const user = userEvent.setup();
      const { unmount } = render(<App now={now} />);
      await addTodos(user, 'Buy milk');
      unmount();

      render(<App now={now} />);
      expect(todoTexts()).toEqual(['Buy milk']);
    });

    it('restores the selected list from the URL hash', () => {
      window.location.hash = '#/someday';
      render(<App now={now} />);
      expect(heading()).toHaveTextContent('Someday');
    });

    it('writes the selected list to the URL hash', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await goTo(user, 'Upcoming');
      expect(window.location.hash).toBe('#/upcoming');
    });
  });

  describe('keyboard', () => {
    it('focuses New todo when n is pressed outside a text field', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await user.click(document.body);
      await user.keyboard('n');

      expect(screen.getByLabelText('New todo')).toHaveFocus();
      expect(screen.getByLabelText('New todo')).toHaveValue('');
    });

    it('closes the open detail with Escape', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await addTodos(user, 'Buy milk');
      await openDetails(user, 'Buy milk');
      expect(screen.getByLabelText('Notes for Buy milk')).toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.queryByLabelText('Notes for Buy milk')).not.toBeInTheDocument();
    });
  });

  describe('blog', () => {
    it('opens the new post form from the sidebar', async () => {
      const user = userEvent.setup();
      render(<App now={now} />);
      await goTo(user, 'New post');

      expect(heading()).toHaveTextContent('New post');
      expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();
      expect(window.location.hash).toBe('#/blog/new');
      const link = within(screen.getByRole('navigation', { name: 'Lists' })).getByRole('link', {
        name: 'New post',
      });
      expect(link).toHaveAttribute('aria-current', 'page');
    });

    it('opens the form from the URL hash and keeps it open after a reload', () => {
      window.location.hash = '#/blog/new';
      const { unmount } = render(<App now={now} />);
      expect(heading()).toHaveTextContent('New post');
      unmount();

      render(<App now={now} />);
      expect(heading()).toHaveTextContent('New post');
      expect(screen.getByLabelText('Title')).toBeInTheDocument();
    });

    it('saves a published post with today’s date', async () => {
      const user = userEvent.setup();
      const { unmount } = render(<App now={now} />);
      await goTo(user, 'New post');
      await user.type(screen.getByLabelText('Title'), 'Hello');
      await user.type(screen.getByLabelText('Body'), 'World');
      await user.click(screen.getByRole('button', { name: 'Publish' }));

      expect(screen.getByRole('status')).toHaveTextContent('Post published');
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).posts).toEqual([
        { id: 1, title: 'Hello', body: 'World', createdAt: '2026-12-16' },
      ]);
      unmount();

      render(<App now={now} />);
      expect(loadState().posts).toHaveLength(1);
    });

    it('keeps to-dos saved before blog posts existed', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          todos: [{ id: 1, text: 'Buy milk', createdAt: '2026-12-01' }],
          projects: [],
          areas: [],
          nextTodoId: 2,
        }),
      );
      const user = userEvent.setup();
      render(<App now={now} />);
      expect(todoTexts()).toEqual(['Buy milk']);

      await goTo(user, 'New post');
      await user.type(screen.getByLabelText('Title'), 'First post{Enter}');
      await goTo(user, 'Inbox');

      expect(todoTexts()).toEqual(['Buy milk']);
      const saved = loadState();
      expect(saved.todos.map((t) => t.text)).toEqual(['Buy milk']);
      expect(saved.posts.map((p) => p.title)).toEqual(['First post']);
    });

    it('shows search results instead of the form while searching', async () => {
      const user = userEvent.setup();
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, todos: [{ id: 1, text: 'Buy milk' }] }),
      );
      window.location.hash = '#/blog/new';
      render(<App now={now} />);

      await user.type(screen.getByLabelText('Quick find'), 'milk');
      expect(screen.queryByLabelText('Title')).not.toBeInTheDocument();
      expect(todoTexts('Search results')).toEqual(['Buy milk']);

      await user.clear(screen.getByLabelText('Quick find'));
      expect(heading()).toHaveTextContent('New post');
    });
  });
});
