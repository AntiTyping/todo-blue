/*
 * The "New post" view: a Title / Body form that publishes a blog post.
 */
import { useRef, useState, type FormEvent } from 'react';
import { NotesIcon } from './Icons';

interface NewPostFormProps {
  onPublish: (title: string, body: string) => void;
}

export default function NewPostForm({ onPublish }: NewPostFormProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [published, setPublished] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onPublish(trimmed, body);
    setTitle('');
    setBody('');
    setPublished(true);
    titleRef.current?.focus();
  }

  return (
    <section className="list-view" aria-labelledby="list-title">
      <header className="list-view__header">
        <div className="list-title">
          <NotesIcon className="list-title__icon icon--blog" size={28} />
          <h1 className="list-title__text" id="list-title">
            New post
          </h1>
        </div>
      </header>

      <form className="post-form" aria-label="New blog post" onSubmit={handleSubmit}>
        <label className="post-form__label" htmlFor="post-title">
          Title
        </label>
        <input
          id="post-title"
          ref={titleRef}
          className="field"
          type="text"
          placeholder="Post title"
          autoComplete="off"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setPublished(false);
          }}
        />

        <label className="post-form__label" htmlFor="post-body">
          Body
        </label>
        <textarea
          id="post-body"
          className="field post-form__body"
          rows={10}
          placeholder="Write your post..."
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            setPublished(false);
          }}
        />

        <div className="post-form__actions">
          <button className="button button--primary" type="submit" disabled={!title.trim()}>
            Publish
          </button>
          {/* Always mounted so screen readers announce the message when it appears. */}
          <p role="status" className="post-form__status">
            {published ? 'Post published' : ''}
          </p>
        </div>
      </form>
    </section>
  );
}
