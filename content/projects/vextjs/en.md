A TypeScript framework with a shared route model for HTTP APIs and server-rendered React.

## Use cases and boundaries

Keep URL registration, validation and reusable services together when a page and API work with the same resource. The Native full-stack starter keeps URL entry points in `src/routes/` and lets route handlers render React pages with `res.render`. [Pinned route and frontend layout](https://github.com/devcodex-labs/vextjs/blob/0d9cff617631e07174004d427a0f75b58618db8f/website/docs/en/guide/project-structure.md)

## Getting started and compatibility

To add VextJS to an existing project, install the released package.

```sh
npm install vextjs@2.1.0
```

On Node.js `^20.19.0 || >=22.12.0`, run the following to create a new TypeScript project with full-stack React and the Native adapter.

```sh
npx vextjs@2.1.0 create my-app
cd my-app
npm run dev
```

Open `http://localhost:3000/` to check the starter page. Verify runtime routes, hydration and any static deployment in the environment where you use them. [v2.1.0 release README](https://github.com/devcodex-labs/vextjs/blob/28ec24dfed6ac02da8824e15964a36baddf2acb0/README.md) · [Pinned later source README](https://github.com/devcodex-labs/vextjs/blob/6a20c5ffee65078bc5c496d827a8fe0320481a74/README.md)

## Public contribution record

Rocky’s public scaffold contribution separates generated local and bootstrap configuration. [GitHub commit and authorship](https://github.com/devcodex-labs/vextjs/commit/0d9cff617631e07174004d427a0f75b58618db8f)
