# todo-blue

A small single-page app built with Vite, React and TypeScript.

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
docker compose up --build                    # build the image and start the app
                                             # then open http://localhost:8080
docker compose down                          # stop and remove the container
APP_PORT=3000 docker compose up --build      # serve on a different host port
```

The image is a multi-stage build: a `node:24-alpine` stage runs `npm ci` and `npm run build`, and
an `nginx:1.27-alpine` stage serves the resulting `dist/` (see `Dockerfile` and `nginx.conf`).
Unknown paths fall back to `index.html`, so client-side routes work. This is a production-like
build, not a hot-reloading dev server; use `npm run dev` for that.
