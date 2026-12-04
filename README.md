# DevCodex Labs site

The organization site's source. T01 provides a local, bilingual VextJS SSR preview and static candidate.

With Node.js 24.22.2 and npm 11.19.1:

```sh
npm ci --ignore-scripts
npm run verify
node scripts/preview-site.mjs
```

The preview prints its loopback URL and runs until stopped. It serves only `out/`. To work on the Vext app directly, run `npm run dev`. The repository-root `index.html` is the existing Pages landing page. The checks and export use Vext's production build and write their independent candidate under `out/`.

See [T01 contracts and release gate](docs/t01-foundation.md) and the [confirmed technical design](docs/devcodex-labs-site-technical-design-v1.1.md). The current Pages source is `main:/`; a push to that source can publish directly.
