import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NewPostForm from './NewPostForm';

function setup() {
  const onPublish = vi.fn();
  const user = userEvent.setup();
  render(<NewPostForm onPublish={onPublish} />);
  const title = screen.getByLabelText('Title');
  const body = screen.getByLabelText('Body');
  const publish = screen.getByRole('button', { name: 'Publish' });
  return { onPublish, user, title, body, publish };
}

describe('NewPostForm', () => {
  it('shows the heading and labelled fields', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'New post' })).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'New blog post' })).toBeInTheDocument();
    expect(screen.getByLabelText('Body').tagName).toBe('TEXTAREA');
  });

  it('keeps Publish disabled until the title has text', async () => {
    const { user, title, publish } = setup();
    expect(publish).toBeDisabled();

    await user.type(title, '   ');
    expect(publish).toBeDisabled();

    await user.type(title, 'Hi');
    expect(publish).toBeEnabled();
  });

  it('publishes the trimmed title and the body', async () => {
    const { onPublish, user, title, body, publish } = setup();

    await user.type(title, '  Hello  ');
    await user.type(body, 'Body text');
    await user.click(publish);

    expect(onPublish).toHaveBeenCalledTimes(1);
    expect(onPublish).toHaveBeenCalledWith('Hello', 'Body text');
  });

  it('clears the form, confirms and focuses the title after publishing', async () => {
    const { user, title, body, publish } = setup();
    expect(screen.getByRole('status')).toHaveTextContent('');

    await user.type(title, 'Hello');
    await user.type(body, 'World');
    await user.click(publish);

    expect(title).toHaveValue('');
    expect(body).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('Post published');
    expect(title).toHaveFocus();
    expect(publish).toBeDisabled();
  });

  it('clears the confirmation when the user types again', async () => {
    const { user, title, publish } = setup();

    await user.type(title, 'Hello');
    await user.click(publish);
    expect(screen.getByRole('status')).toHaveTextContent('Post published');

    await user.type(title, 'N');
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('allows an empty body and submits with Enter in the title', async () => {
    const { onPublish, user, title } = setup();

    await user.type(title, 'Title only{Enter}');

    expect(onPublish).toHaveBeenCalledWith('Title only', '');
  });
});
