---
id: "startup-and-route-readiness"
slug: "startup-and-route-readiness"
lang: "en"
title: "Resolve startup configuration once and signal readiness after an empty route scan"
summary: "VextJS 2.2.1 and the OpenTelemetry VextJS adapter show how to make provider evaluation, route readiness, and diagnostic output independently verifiable."
status: "published"
publishedAt: "2026-12-22"
updatedAt: null
author: "devcodex-labs"
category: "application-data"
tags: ["routing", "validation", "observability"]
projects: ["vextjs", "opentelemetry"]
series: "system-boundaries"
seriesOrder: 11
featured: false
---

A configuration provider can perform I/O during startup. A route scan can succeed with zero routes. Both cases matter to plugins that depend on when the framework resolves configuration and when it announces that routes are ready.

## Use one provider result to choose how the application starts

The VextJS production CLI now evaluates bootstrap providers once in the primary process, validates the resulting configuration, and uses it to select single-process or Cluster mode. In Cluster mode, workers reuse the provider patch produced by the primary process. A required provider error or invalid configuration stops startup before port conflict handling. These behaviors can be checked by counting provider calls and comparing the provider-derived settings seen by workers. [Implementation and regression tests](https://github.com/devcodex-labs/vextjs/commit/21b48b39ccc034401e40240c10263c109004421c)

## An empty route scan still completes the loading phase

A successful scan now emits the existing `routes:ready` hook even if the routes directory is missing or empty. Development reloads use the same loading path. Deleting the last file-based route can therefore still give hook listeners a chance to register their routes on the replacement adapter. The source tests cover startup and the transition to zero file-based routes during development. [Route loader and reload tests](https://github.com/devcodex-labs/vextjs/commit/21b48b39ccc034401e40240c10263c109004421c)

The OpenTelemetry VextJS adapter gives that hook a concrete consumer. Version 2.1.20 enables `GET /_otel/status` by default. Setting `statusEndpoint: false` skips both initial registration and hook-based registration on reload while telemetry collection remains enabled. At the log export boundary, the adapter filters selected top-level structured fields, including configured redaction names, and omits the raw message and stack when serializing an `Error` object. It forwards the original arguments to the application logger. The adapter tests check endpoint registration, telemetry setup, and both logging outputs. [Adapter changes and tests](https://github.com/devcodex-labs/opentelemetry/commit/2dd0dc39d7e9780138711c7b030c7c255687108c) · [npm package](https://registry.npmjs.org/@devcodex/opentelemetry/2.1.20)

## What the package and CI each establish

npm recorded VextJS 2.2.1 at 10:21 UTC on December 22. The published tarball contains the startup, route loader, and development reload changes described here. Its registry metadata omits `gitHead`, and the public Git tag and GitHub Release lookups for 2.2.1 returned no match. The public CI run for the implementation commit passed the unit and integration jobs on Node.js 20 and 22. The run failed overall at the website production dependency audit. [npm package](https://registry.npmjs.org/vextjs/2.2.1) · [Public CI run](https://github.com/devcodex-labs/vextjs/actions/runs/51028673781)

For an application that uses both packages, three checks exercise the boundaries directly. Count provider evaluations in single-process and Cluster startup. Remove the last file-based route and verify that the enabled status endpoint returns after reload. Disable the endpoint and check that it stays absent while telemetry continues to reach the configured exporter.
