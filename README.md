# DevCodex Labs site

The organization site's source and its local bilingual VextJS SSR preview.

With Node.js 24.22.2 and npm 11.19.1:

```sh
npm ci --ignore-scripts
npm run verify && node scripts/preview-site.mjs
```

The preview prints its loopback URL and serves the validated snapshot in `out/` until stopped. Starting a build or acquiring the export workspace invalidates the preview. Open a fresh preview after a successful export. If installing a snapshot fails, the previous snapshot is kept for inspection or recovery. After a snapshot and its readiness marker are installed, a cleanup warning leaves the new snapshot ready. The next export can retry cleanup for the recorded completed workspace. Local export state lives outside `out/`.

To work on the Vext app directly, run `npm run dev`. Use the exported preview to check static resources, directory URLs, and local fonts. The repository-root `index.html` is the existing Pages landing page.

For private content review, put `content/` and its referenced `assets/content/` in a dedicated directory outside the checkout. After building the app, run `node scripts/review-content.mjs <private-directory>`. The review output stays in that directory, uses `noindex`, and excludes review articles and projects from public discovery files. Approval is required before moving material into the tracked `content/`, except for eligible Engineering Daily articles covered by the maintainer's [standing authorization for unattended publication](docs/release-runbook.md#standing-authorization-unattended-engineering-daily-publication).

`npm run export` builds an index-disabled candidate. `npm run export -- --publication` enables index metadata for an approved public manifest with a founder, project, and published article. It only writes local files. Use the [release gate](docs/t01-foundation.md) before any upload.

See the [release and recovery runbook](docs/release-runbook.md), [T01 contracts and release gate](docs/t01-foundation.md) and the [confirmed technical design](docs/devcodex-labs-site-technical-design-v1.1.md). The current Pages source is `main:/`; a push to that source can publish directly.
