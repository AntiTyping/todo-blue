# todo-blue

A Things-style task manager: a single-page app built with Vite, React and TypeScript.

## Features

- **Lists** in the sidebar:
  - **Inbox** — new, unsorted to-dos.
  - **Today** — to-dos scheduled for today or earlier, or with a deadline that is due or overdue
    (the red badge counts those). Has a separate **This Evening** section.
  - **Upcoming** — to-dos scheduled for a later date (or with a future deadline), grouped by day.
  - **Anytime** — to-dos that can be done now: in a project, or scheduled for today or earlier.
  - **Someday** — to-dos parked for later.
  - **Logbook** — completed to-dos, grouped by completion date. A completed to-do stays in its
    list, struck through, until the next day.
- **Projects** with notes and a progress pie, optionally grouped under **Areas**. Deleting a
  project moves its to-dos to the Inbox.
- **To-do details** (the `›` button on a row): title, notes, checklist, tags, When (Today / This
  Evening / Someday / a date), Deadline, project, and Delete.
- **Blog:** **New post** in the sidebar's Blog group opens a form (at `#/blog/new`) with a Title,
  a Body and **Publish**. Publish stays disabled until the title has text; published posts are
  saved locally with today's date.
- **Quick Find** searches titles, notes and checklist items across all to-dos. The tag chips in a
  list's header filter it by tag.
- **Keyboard:** `n` focuses "New todo"; Enter/Space on a row's `›` button opens or closes its
  details; Escape closes the details, then clears the search.

Data is saved in the browser's `localStorage` (key `todo-blue:v1`); there is no backend or sync.
The selected list is kept in the URL hash (e.g. `#/today`, `#/project/3`, `#/blog/new`), so a
reload keeps the view.

## Requirements

Node.js `^22.22.2` or `>=24.15.0`, and npm. To run with Docker instead, you only need Docker.

## Commands

```sh
npm install       # install dependencies
npm run dev       # start the dev server (http://localhost:5173)
npm test          # run the unit and component tests (Vitest + Testing Library)
npm run lint      # type-check with tsc
npm run build     # type-check and build for production into dist/
npm run preview   # serve the production build locally
```

Before merging, check that `npm run lint && npm test && npm run build` passes.

## Run with Docker

Prerequisite: Docker Engine with the Compose v2 plugin (`docker compose`). Node does not need to
be installed locally.

```sh
docker compose up --build      # build the image and start the app
docker compose port web 80     # print the host address, e.g. 0.0.0.0:55012; open it in a browser
docker compose down            # stop and remove the container
```

The container's port 80 is published on a free host port that Docker picks, so several copies
(e.g. `docker compose -p other up --build`) can run side by side without clashing.

The image is a multi-stage build: a `node:24-alpine` stage runs `npm ci` and `npm run build`, and
an `nginx:1.27-alpine` stage serves the resulting `dist/` (see `Dockerfile` and `nginx.conf`).
Unknown paths fall back to `index.html`, so client-side routes work. This is a production-like
build, not a hot-reloading dev server; use `npm run dev` for that.
