Build HTTP APIs and server-rendered React pages with one routing model.

## Quick start

Create a project and start the development server.

```sh
npx vextjs@2.2.2 create my-app
cd my-app
npm run dev
```

## Design

A page and its API can call the same service. Once the route has the data, it can render HTML or return JSON.

[One route for HTML and JSON ↗](/blog/one-route/)

## Use cases and boundaries

Keep URL registration, validation and reusable services together when a page and API work with the same resource. The Native full-stack starter keeps URL entry points in `src/routes/` and lets route handlers render React pages with `res.render`. [Pinned route and frontend layout](https://github.com/devcodex-labs/vextjs/blob/0d9cff617631e07174004d427a0f75b58618db8f/website/docs/en/guide/project-structure.md)

## Getting started and compatibility

Tested with Node.js 24.22.2. Open `http://localhost:3000/` to view the page. In an existing project, run `npm install vextjs@2.2.2`.

## Public contribution record

Rocky’s public scaffold contribution separates generated local and bootstrap configuration. [GitHub commit and authorship](https://github.com/devcodex-labs/vextjs/commit/0d9cff617631e07174004d427a0f75b58618db8f)
