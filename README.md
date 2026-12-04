# DevCodex Labs site

The organization site's source. T01 provides a local, bilingual VextJS SSR preview and static candidate.

With Node.js 24.22.2 and npm 11.19.1:

```sh
npm ci --ignore-scripts
npm run verify && node scripts/preview-site.mjs
```

The preview prints its loopback URL and serves the validated snapshot in `out/` until stopped. Starting a build or acquiring the export workspace invalidates the preview. Open a fresh preview after a successful export. If installing a snapshot fails, the previous snapshot is kept for inspection or recovery. After a snapshot and its readiness marker are installed, a cleanup warning leaves the new snapshot ready. The next export can retry cleanup for the recorded completed workspace. Local export state lives outside `out/`.

To work on the Vext app directly, run `npm run dev`. The repository-root `index.html` is the existing Pages landing page.

See [T01 contracts and release gate](docs/t01-foundation.md) and the [confirmed technical design](docs/devcodex-labs-site-technical-design-v1.1.md). The current Pages source is `main:/`; a push to that source can publish directly.
