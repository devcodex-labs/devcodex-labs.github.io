---
id: "development-compile-boundary"
slug: "development-compile-boundary"
lang: "en"
title: "After a file save, what does the development server need to recompile?"
summary: "Follow the VextJS 2.6.0 backend compiler from changed entry points to artifact commits and replacement of the live request handler."
status: "published"
publishedAt: "2027-01-01"
author: "devcodex-labs"
category: "application-data"
tags: ["routing", "review"]
projects: ["vextjs"]
featured: false
---

You edit a price formatter and refresh the page. The terminal says the compiler finished, and the page still uses the old format. The output might be stale, or the route might still hold the old function. Those steps change different things: files on disk and call relationships in the running process. Incremental compilation after a save therefore needs separate decisions about which entries to compile, which loaded modules to invalidate, and when a new handler can take traffic.

This article follows the VextJS 2.6.0 backend development compiler, soft reloader, and public tests. Here, on-demand compilation means selecting the compilation scope in response to the kind of change. HTTP requests are not the trigger. The topic was originally scheduled for December 30, 2026. The cited version was released December 31 and the article was published January 1, 2027.

## Check whether the existing set of entry points still holds

Suppose a service has `/orders` and `/health` routes, and the first depends on `price.ts`. Editing the formatter body leaves the filename, output location, and entry set intact. For an existing backend file change, VextJS passes the changed code files to esbuild via `compileFiles` and handles JSON through the data artifact path. Other entries are not compiled again as new outputs in that batch. The backend emits per-file outputs, so the operation is also different from patching a fragment of a single full bundle.

Adding a route or deleting an old module makes the previous entry set stale. On additions, deletions, or changes that require a complete reload, the soft reloader rescans and performs a structural rebuild. The compiler checks whether to replace the esbuild context. Changes to the entry set or the resolved tsconfig path can cause a replacement. The structural path also recalculates the set of outputs owned by the build. If a deleted source still has an artifact on disk, invalidating the import cache alone cannot correct the output inventory.

**Figure 1 · Select scope based on whether the entry set changed.** An edit to an existing module can use targeted compilation. Changes to the entry set require scanning again. Either path must produce coherent artifacts.

~~~mermaid
flowchart TD
  accTitle: Two backend compilation paths after a save
  accDescr: The server classifies changes. It compiles changed entries for ordinary edits and rescans entries for structural changes. Either path validates and commits the output.
  A["Receive change batch"] --> B{"Rescan entries?"}
  B -->|No| C["Compile changed files"]
  B -->|Yes| D["Scan and compile entries"]
  C --> E["Validate and commit artifacts"]
  D --> E
~~~

Emitting fewer files does not make all the surrounding work constant. The targeted path still scans entries, examines configuration, and fingerprints inputs to check for concurrent changes. Editors may save several files or save again while a build is in progress. If the compiler started with version A and then observes version B, outputs cannot be treated as covering B. The compiler reports the mismatch so the caller can handle the pending generation. The number of JavaScript files written is no substitute for measuring end-to-end cost.

## Disk artifacts and live requests have distinct publication points

The compiler asks esbuild for candidate output and uses an artifact transaction to record and write it after checking inputs. Targeted compilation merges updated outputs. The full path commits a complete backend output set. If a complete startup fingerprint matches the recorded artifacts, startup can reuse them and skip its initial rebuild. A public test modifies a managed output externally and verifies that the next startup reports a conflict and preserves the bytes and inventory. Treating every file in a development output directory as owned by the current build would discard that distinction.

The process still has to use the new artifacts. The soft reloader invalidates the module cache, reloads affected services, models, and locales as needed, constructs a route adapter, then swaps the live handler. In the formatter example, only `price.js` and its associated outputs may need to change on disk, yet the already loaded order service may still hold the old reference. Invalidating the affected runtime dependencies lets subsequent requests see the edit.

**Figure 2 · Two commit points give failures different consequences.** A compile failure occurs before cache eviction. After eviction begins, part of the runtime may have changed, so a later failure calls for a cold restart.

~~~mermaid
flowchart TD
  accTitle: Artifact commit and request handler swap
  accDescr: A successful compile commits output and then invalidates loaded modules. It swaps the handler after rebuilding. A compile failure leaves the old handler in place, and a failure after invalidation requests a cold restart.
  A["Compile candidate"] -->|Fail| B["No handler swap"]
  A -->|Pass| C["Commit artifacts"]
  C --> D["Invalidate and rebuild"]
  D -->|Pass| E["Swap handler"]
  D -->|Fail| F["Request cold restart"]
~~~

Certain changes are also known to be a poor fit for local replacement. Scheduled jobs retain closures obtained at startup. If a job dependency is invalidated, the soft reloader requests a cold restart. A large cache invalidation cascade can do the same. Incremental compilation can save work for frequent small edits, and a clear recovery path is needed once runtime changes have started. A small project that can start a new process after every save might prefer its simpler model. At the other extreme, rules based only on filename extensions miss deletions, shared services, and startup resources.

## Check the file and the actual request separately

One public compiler fixture starts the compiler, edits an existing entry, and checks the output with `compileSingle`. It then adds a file and tests the new entry with `rebuildWithNewEntryPoints`. Another restarts with unchanged inputs and checks a cache hit along with unchanged output bytes and modification time. The soft reload tests separately force compile and structural rebuild failures and check that there is no handler swap. Both the compiler and soft reload suites at the fixed commit passed on Node.js 24.22.2. Together these checks address whether a file changed, whether outputs were written, and whether requests use a new handler.

For a teaching exercise, obtain price A on the first request, edit the shared function to return B, record the compilation entries and route reload, then send a new request and expect B. Introduce a syntax error and check that the failure precedes the swap. Repair it and expect C. Finally delete a route, wait for the structural rebuild, and check that the route returns 404 while the health endpoint still works. Keep observations of files, artifacts, and actual HTTP responses. The backend case does not measure general speed, frontend HMR, production deployments, or lossless replacement of arbitrary plugin state.

- [VextJS v2.6.0 release](https://github.com/devcodex-labs/vextjs/releases/tag/v2.6.0)
- [Backend development compiler](https://github.com/devcodex-labs/vextjs/blob/5bb4521e3341e1f02c747a63a8d946d4525e18f5/src/lib/dev/compiler.ts)
- [Soft reloader and handler swap](https://github.com/devcodex-labs/vextjs/blob/5bb4521e3341e1f02c747a63a8d946d4525e18f5/src/lib/dev/soft-reloader.ts)
- [Startup, cache, and structural compilation fixtures](https://github.com/devcodex-labs/vextjs/blob/5bb4521e3341e1f02c747a63a8d946d4525e18f5/test/unit/dev-compiler.test.ts)
- [Cold restart and swap tests](https://github.com/devcodex-labs/vextjs/blob/5bb4521e3341e1f02c747a63a8d946d4525e18f5/test/unit/soft-reloader.test.ts)
