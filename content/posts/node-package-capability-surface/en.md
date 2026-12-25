---
id: "node-package-capability-surface"
slug: "node-package-capability-surface"
lang: "en"
title: "The Node.js package describes RPC. Why does the import fail?"
summary: "Use Commflow 0.0.2 to distinguish a capability description from a published runtime and give versioned docs an executable counterexample."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "ai-engineering"
tags: ["validation","review"]
projects: ["commflow"]
featured: false
---

A team plans to replace its HTTP client. A communication library's README lists Request, SSE, RPC, and Socket. An engineer copies the RPC example, finds the design in the repository, and then discovers that the installed package cannot import it. An AI coding tool can make the same mistake when it turns a retrieved design document into a callable operation. The crucial property of the documentation is whether the reader can place a claim in the installed version: an executable interface, a readable capability description, or a runtime still on the roadmap.

The published Commflow 0.0.2 release is a concrete case. npm associates it with commit `855b197` from July 27, 2026. Its installed entry point exposes descriptors for request, SSE, RPC, and socket. It exposes no outbound HTTP client, RPC procedure runtime, or socket runtime in that version. The public documentation labels designs for those APIs as planned and provides a quick start for the currently available surface. The manifest's `rpc` descriptor recognizes a channel. Constructing an RPC client calls for an implemented and exported entry point.

## Start a package review with the consumer's call

Node's `exports` map identifies the public package entry point and subpaths. It can route different loading conditions to different files. Reading the source shows how the library is organized. npm delivers only the packaged files, and Node resolves an import against the public export map. If declaration files and runtime files come from different builds, type checking may pass while execution fails on a missing export. A file included in the package can also be private to its implementation. Depending on its filesystem path makes compatibility difficult for the maintainer to see and preserve.

**Figure 1 · From a named capability to an executable path.** Conceptual flow. A consumer checks the installable version, public entry point, exported symbol, and minimal behavior.

~~~mermaid
flowchart TD
  accTitle: From capability description to consumer behavior
  accDescr: Resolve the installed public entry point, then verify the symbol and run a minimal supported example.
  A["Capability in documentation"] --> B["Identify version and package"]
  B --> C{"Public entry resolves?"}
  C -->|"No"| D["Record as planned or unavailable"]
  C -->|"Yes"| E["Verify symbol export"]
  E --> F["Run minimal consumer example"]
~~~

This small consumer uses the published Commflow 0.0.2 package and makes no network request. A CI check can also assert that the root is missing a proposed runtime export. The deliberate negative subpath import below pins what is outside that release. When an RPC client ships, change the expected boundary together with the first runnable public example.

~~~javascript
import assert from 'node:assert/strict';
import createManifest, { COMMFLOW_CHANNELS } from 'commflow';

assert.deepEqual(createManifest().channels, COMMFLOW_CHANNELS);
await assert.rejects(import('commflow/rpc'), {
  code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'
});
~~~

Run source-level tests for fast feedback on behavior. Then run a package consumer test in an empty folder that installs the actual archive, imports its public interface under a supported Node version, and checks an observable result. For TypeScript support, compile positive and expected-failure cases with a genuine consumer configuration. When more than one module system is promised, test the promised modes individually. A recent Node version being able to require one ESM file does not broaden a published compatibility contract. Commflow's public packed-consumer script demonstrates an offline install in a temporary consumer directory followed by checks of default and named exports and package metadata. A test for a planned-but-unavailable export checks a different property from an archive digest used to identify a release.

## Let versioned documentation and coding tools share the contract

One practical policy is to bind the stable quick start to a particular package version, import path, and minimum behavior. Stable runnable examples should execute on that version. Preview pages can mark the status and intended surface, with a consumer probe as a condition for promoting an example. Machine-readable data used by coding tools can carry a provider, version, entry point, and availability alongside the capability name. Before issuing a call, the tool can check whether the active host has the capability. A “planned” marker helps both people and models read a guide. The executable decision still comes from a supported entry point or registration result. Detailed roadmap examples are useful when readers also get enough version and status information to act on them.

On December 25, 2026, a separate consumer directory checked the npm 0.0.2 package with Node.js 24.22.2. The root offered the default factory, its named equivalent, and the channel constant. The metadata subpath exposed the installed version. The root namespace contained those three exports, and importing `commflow/rpc` produced the expected error. The check establishes the installed surface for that version. It does not measure future runtimes, protocols, performance, or every TypeScript configuration. Later public documentation from the same source tree still has to be tied to the package it describes. A clearer README in a newer checkout is only useful if the reader can identify the installed release.

### Make the failure point to the next check

In a clean consumer, report the installed version and the resolved entry. If the module cannot be found, start with the install, lockfile, and working directory. A subpath outside the export map sends you to the public entry map and the installed version. Finding a similarly named source file seldom changes that contract. If the module loads but lacks the function, check whether declarations and runtime files came from the same build. If the function is callable but produces a surprising result, reduce it to the smallest behavior probe. This order helps a documentation maintainer and an automated consumer give the next step based on the actual failure.

Keep a counterexample around an upgrade or downgrade. An example might run in a future package while a consumer still pins the previous one. Assert a real result with the new version and check that the old-version error points to the version or entry rather than failing later in application logic. For conditional exports, also exercise an unsupported loading condition and verify that supported consumers resolve the intended file. A positive assertion for a promised symbol and a focused negative case for a tempting roadmap path are often more actionable than a snapshot of every export.

If your project is evolving an API, choose one example a reader could plausibly mistake for runnable. Connect its version and entry point to an observable result. Add an installed consumer check for it and a nearby counterexample. When documentation, declarations, or package exports change, the same import path will let both a person and an automated tool check the promise.

- [Commflow 0.0.2 distribution metadata](https://registry.npmjs.org/commflow/0.0.2)
- [Export map at the published source revision](https://github.com/devcodex-labs/commflow/blob/855b1973d16e6e6adc5fa48e3a3ac8ee3a04ce86/package.json)
- [Runtime exports at the published source revision](https://github.com/devcodex-labs/commflow/blob/855b1973d16e6e6adc5fa48e3a3ac8ee3a04ce86/src/index.ts)
- [Packed-consumer check in the later public revision](https://github.com/devcodex-labs/commflow/blob/ea840be74e417ebf814252dfc6b763fab1e66de5/scripts/verify-packed-consumer.mjs)
- [RPC guide marked as planned](https://github.com/devcodex-labs/commflow/blob/ea840be74e417ebf814252dfc6b763fab1e66de5/docs/en/rpc.md)
- [Node.js 24.22.2 package entry points and subpaths](https://nodejs.org/download/release/v24.22.2/docs/api/packages.html#package-entry-points)
