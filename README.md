# todo-blue

A small single-page todo app built with Vite, React and TypeScript. You can type a todo and add it
to the list with the "Add" button or by pressing Enter. Todos are kept in memory only, so they are
lost when the page reloads.

## Requirements

Node.js `^22.22.2` or `>=24.15.0`, and npm.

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
