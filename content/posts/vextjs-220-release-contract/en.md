---
id: "vextjs-220-release-contract"
slug: "vextjs-220-release-contract"
lang: "en"
title: "What VextJS 2.2.0 promises to consumers"
summary: "VextJS 2.2.0 brings opt-in model documentation and dependency upgrades into one release. Its published tarball and two plugin updates show how to verify the resulting compatibility contract."
status: "published"
publishedAt: "2026-12-21"
updatedAt: null
author: "devcodex-labs"
category: "application-data"
tags: ["review", "validation", "data", "observability"]
projects: ["vextjs", "monsqlize", "opentelemetry", "nacos"]
series: "system-boundaries"
seriesOrder: 10
featured: false
---

A VextJS application can upgrade to 2.2.0 and keep its existing Models page, then add Prisma declarations to that page in a separate change. Those two operations carry different compatibility expectations. The upgrade changes dependencies, while adding a documentation source changes which files the Docs interface reads and displays. The 2.2.0 release brings both into one version and records what each operation means for an existing application.

## One version across source, docs and distribution

The preparation commit brought the changes from the unpublished 2.2.1 candidate into 2.2.0. It aligned `package.json` and the root lockfile with the documentation channels, the capability manifest, CLI examples, the changelog and the migration notes. For someone upgrading from 2.1.0, the public comparison is with 2.2.0. That comparison includes both the Models Docs extension and the dependency changes. [Preparation commit](https://github.com/devcodex-labs/vextjs/commit/3d6b88ea742744e9d92a416e78aac348161a7616) · [2.2.0 changelog](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/changelogs/v2.2.0.md)

The annotated `v2.2.0` tag resolves to that commit. The GitHub Release records December 21 at 01:55 UTC, and npm records 2.2.0 at 02:00 UTC with the `latest` dist-tag. The release run checked version alignment and used one packed candidate across the Ubuntu and Windows consumer jobs on Node.js 20 and 22. All four jobs succeeded. The publish job used the qualified tarball after final preflight. The npm tarball matches the registry’s SHA-512 integrity value, and the registry provenance record names the same digest, tag commit and GitHub Actions run. That gives consumers a way to identify the exact bytes associated with the version. [GitHub Release](https://github.com/devcodex-labs/vextjs/releases/tag/v2.2.0) · [Release run](https://github.com/devcodex-labs/vextjs/actions/runs/50707657822) · [npm metadata](https://registry.npmjs.org/vextjs) · [npm provenance](https://registry.npmjs.org/-/npm/v1/attestations/vextjs@2.2.0)

## Review documentation and runtime behavior separately

With Docs enabled and `openapi.docs.code.models.parsers` omitted, the default monSQLize scan and legacy model links still apply. A mixed project can explicitly list `monsqlize` alongside a Prisma source. The built-in parser reads a subset of Prisma 6 syntax from the configured files, so an application can document a model from its declaration alone. `ModelDocsParser` lets applications add other sources that receive selected source text. The Sequelize 6 reference implementation illustrates a limited set of JavaScript `sequelize.define` and TypeScript `Model.init` declarations. The documentation contract covers the metadata the parser can derive. The runtime contract still belongs to the application’s database layer and its `app.db` integration. [Models Docs guide](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/website/docs/en/guide/openapi.md#static-models-documentation) · [Sequelize parser example](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/test/fixtures/docs-models/sequelize-parser.ts)

VextJS also pins `monsqlize@4.0.1` with MongoDB driver `7.9.1`, and `sharp@0.35.6`. The supported Node.js range remains `^20.19.0 || >=22.12.0`. An application that imports monSQLize directly should align its version with VextJS to share the Model registry. Applications that supply `timeoutMS` or `timeoutMode` should review the driver change. Vext’s `database.maxTimeMS` controls server-side query execution and has its own semantics. For a mixed project, a focused upgrade review can check one existing Docs link and one new Prisma entry, then separately exercise the application’s registry lookup and query timeout behavior. [Migration notes](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/MIGRATION.md#upgrading-to-220)

## Plugins make the compatibility questions concrete

Two plugin patches published to npm on the same day show where downstream checks belong. `@devcodex/opentelemetry@2.1.19` includes changes that preserve the status of typed VextJS HTTP errors in telemetry, restore its status endpoint on route reloads that emit `routes:ready`, and preserve parent span IDs in JSONL output. `@devcodex/nacos@0.2.12` attaches the remote configuration object during plugin setup so a subscription can deliver the first value after an empty or failed initial fetch. It also maps the public namespace to the empty Config API tenant for long polling. These are consumer behaviors that a framework version alone cannot specify. They suggest testing an error response alongside its telemetry, and a configuration update that arrives after startup. [OpenTelemetry change](https://github.com/devcodex-labs/opentelemetry/commit/ac6fca432bb80eb42e52d89c994fd9d671a10339) · [OpenTelemetry npm package](https://registry.npmjs.org/@devcodex/opentelemetry/2.1.19) · [Nacos change](https://github.com/devcodex-labs/nacos/commit/60f87a09deb595532f9aae8ad1a8a93f6dbd1d6d) · [Nacos npm package](https://registry.npmjs.org/@devcodex/nacos/0.2.12)
