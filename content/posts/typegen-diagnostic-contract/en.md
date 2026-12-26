---
id: "typegen-diagnostic-contract"
slug: "typegen-diagnostic-contract"
lang: "en"
title: "When static analysis is incomplete, why keep the reasons separate?"
summary: "Three VextJS Typegen fixtures show how to reduce terminal noise while preserving the diagnostics and completeness checks that automation uses."
status: "published"
publishedAt: "2026-12-26"
author: "devcodex-labs"
category: "application-data"
tags: ["validation", "observability"]
projects: ["vextjs"]
featured: false
---

While editing a plugin, you might get two messages that say “static projection is incomplete.” One points to a factory imported from another module. The analyzer recognizes the call, but the source in front of it cannot establish what the factory returns. The other points to a dynamic service lookup in your application. Its key only becomes known at runtime. Both messages identify a gap in the evidence, and each calls for a different follow-up. Repeating one generic warning makes the actionable case hard to find. Deleting an expected warning from the result would also hide a gap from programs that consume it.

VextJS addressed this in public commit `a9df63d`, dated December 25, 2026 UTC. Typegen reads source to generate TypeScript declarations and an optional project service manifest. Static projection means mapping what the supported syntax can establish into those outputs. An extension name can make it into the tool’s view while an unresolved dynamic lookup remains a gap. The change presents different reasons in the terminal and keeps the result fields and warning order used by machines. This article concerns that source revision. Its version field still reads 2.2.2, while the published `v2.2.2` tag points to an earlier commit.

## A reason tells you what to check next

The public regression test creates the following three files. These are the relevant excerpts. The package names are inputs to source analysis. The test installs neither package nor executes either factory.

~~~typescript
// A · src/services/dynamic.ts
export default class Dynamic {
  run(key) { return this.app.services[key]; }
}

// B · src/plugins/factory.ts
import make from "unknown-package";
export default make();

// C · src/plugins/mixed.ts
import { make } from "@scope/plugin/factory";
export const appExtensions = {};
export default make();
~~~

The service key in the first file is computed. The index cannot establish which service it depends on. In the second file, the default export directly calls a value import whose module string has the shape of a package name. Those facts are enough to record `package-factory`. The third file has the same factory shape and also declares `appExtensions = {}`, a form outside the indexer’s supported extension declaration. Two reasons can therefore belong to one file. A single-label model could overwrite the declaration problem as soon as it recognized the factory.

A bare specifier is an import string such as `unknown-package`. The analyzer recognizes the string and binding without running the module resolver. The loader, workspace, exports conditions, installation, and available declarations affect later checks. Even for a module that resolves, the return value and runtime extensions remain unverified here. A developer can check the installed dependency and entry first, then verify typings and runtime registration in their respective environments. A static tool can stay useful offline without making those checks implicit prerequisites.

**Figure 1 · How the source evidence reaches two audiences.** Conceptual diagram. The reasons and warning positions come from the same generation. Terminal rendering can change while JSON retains the result.

~~~mermaid
flowchart TD
  accTitle: From source evidence to terminal and JSON
  accDescr: The source index records reasons by file. Generation produces ordered warnings with matching positions. The terminal uses the reasons to display them while JSON preserves the result.
  A["Static source index"] --> B["Reasons per file"]
  B --> C["Ordered warnings"]
  C --> D["Terminal display"]
  C --> E["Original JSON"]
~~~

## Display the expected limitation and keep the mixed warning

The implementation hands the terminal formatter a reason set and a `warningIndex`. The generator records the position before appending the corresponding warning, tying that position to the current generation. The terminal treats a file as information-only when its sole reason is `package-factory`. A file with that reason plus another one remains a warning and also counts toward the factory information summary. Machine mode serializes the Typegen result directly. Reason sets serve the presenter internally. They do not add fields to public JSON or require a second source scan.

| # | Terminal | JSON order |
| --- | --- | --- |
| A | Warning | 1st |
| B | Factory information | 2nd |
| C | Warning + factory summary | 3rd |

The regression generates declarations and a manifest, then runs `--check --json` against those files. It asserts the human output through the logger calls and verifies that machine mode emits one JSON document with `ok`, `complete`, `files`, `diagnostics`, `warnings`, and `manifest`. The warning order is the one in the table. The fixture explicitly requests `--write-manifest`, so the presence of `manifest` is specific to that invocation. The normal dev preflight uses a summary. `vext typegen` or verbose lifecycle logging shows the affected files.

A useful counterexample keeps the shape of the factory call while introducing a competing binding for the imported name. The public source-index test expects `ambiguous-factory-binding`, which prevents an information-only classification. Type-only imports, conditional expressions, local factories, and relative imports in those fixtures are treated as opaque exports. Some are intentionally unsuitable for typechecking. Their role is to challenge what the parser can safely conclude from readable syntax. Keeping the counterexamples makes it harder for a later implementation to reduce the rule to matching package-shaped strings.

Another regression to watch for is attaching a reason to the wrong warning. Suppose the tool adds a configuration warning before the source warnings. If it saves the positions and then inserts at the head of the array, an old position can now identify a different warning. The formatter might demote the warning that would have sent an engineer to fix application code. A maintenance test can add an unrelated warning and check that human mode preserves its severity and machine mode preserves its position. If the tool later needs to merge diagnostics from independent scanners, consider stable diagnostic IDs so the terminal can associate reasons after the merge.

## Give automated consumers two decisions

The three-file fixture returns `ok: true` and `complete: false`. The first field says that no blocking condition occurred in this command. The second reports a gap in static projection. Typegen computes `complete` during generation. It computes `ok` later from error-level diagnostics and whether generated files or an optional manifest are stale. With `--check`, a missing or byte-different output is stale, even if the analyzer can fully understand the source. Conversely, the files on disk can match a candidate generated from incomplete analysis.

**Figure 2 · A decision path for a machine consumer.** Teaching diagram. This example assumes the consumer needs a complete manifest. A freshness check can use a narrower policy.

~~~mermaid
flowchart TD
  accTitle: Check command result and then static coverage
  accDescr: Resolve blockers or stale output when the command fails. If it succeeds, separately check static coverage. An incomplete manifest retains the gap. Complete means complete in the static scope.
  A["Command result"] --> B{"ok?"}
  B -->|"No"| C["Fix failure"]
  B -->|"Yes"| D{"complete?"}
  D -->|"No"| E["Keep the gap"]
  D -->|"Yes"| F["Static scope covered"]
  C ~~~ E
~~~

A CI job that only compares generated declarations can use command and file status and leave coverage diagnosis to a later step. A tool that schedules work from the dependency manifest has a stronger requirement. Missing one dynamic reference may change its decision. It can require `complete` or return an explicitly partial result with the gaps available for inspection. Scraping how many times the terminal says `warning` ties that decision to presentation. A quiet console can simply reflect summarization.

For a smaller tool with little noise, one display level can still be sufficient if it keeps all the original results. Exposing structured reasons to machines would be a separate contract change and deserves an explicit compatibility plan. Executing a plugin to fill gaps has different prerequisites: installation, configuration, runtime authority, and possible side effects. This case shows what is achievable earlier. Keep the reasons, adjust the terminal view, and preserve the coverage signal for programs that depend on it.

### Test the two flags in opposite directions

Run the public fixtures from an isolated checkout of the pinned commit. For this article, both test files were run with the committed lockfile, Node.js 24.22.2, and npm 11.19.1. All 37 tests passed.

~~~bash
npm ci --ignore-scripts
npm test -- test/unit/cli/typegen.test.ts \
  test/unit/tooling/project-index-source-view.test.ts
~~~

A separate local test called the CLI command function directly on the three synthetic inputs. It checked the two terminal warnings, the two factory files counted by the summary, the three JSON warnings, and both status fields. A second fixture within that test contained only static configuration and had no generated declarations. Running `--check --json` on it returned `ok: false` and `complete: true`. Missing artifacts caused the failure. Use both fixtures when designing a consumer to guard against collapsing the two flags into one success signal.

All 19 jobs in the public CI run for this commit succeeded. The local results above cover the pinned source and synthetic projects. Package distribution, resolution in a real consumer project, and runtime extension registration require their own evidence. In another tool, start with a known limitation and a second fixture with an additional problem in the same file. Run human and machine modes against both. The difference between those cases is a much sharper test of a filter than counting warnings in a green build.

- [Public commit and change scope](https://github.com/devcodex-labs/vextjs/commit/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58)
- [Factory syntax classification](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/src/tooling/project-index/package-factory.ts)
- [Typegen result and completeness](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/src/tooling/typegen/index.ts)
- [CLI presentation rules](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/src/cli/utils/typegen-warnings.ts)
- [Regression fixture for both outputs](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/test/unit/cli/typegen.test.ts#L168-L229)
- [Source-index counterexamples](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/test/unit/tooling/project-index-source-view.test.ts#L50-L143)
- [Typegen command documentation](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/website/docs/en/guide/cli.md)
- [CI run for the pinned source](https://github.com/devcodex-labs/vextjs/actions/runs/51802810289)
- [v2.2.2 release record](https://github.com/devcodex-labs/vextjs/releases/tag/v2.2.2)
- [Node.js ESM specifiers](https://nodejs.org/download/release/v24.22.2/docs/api/esm.html#terminology)
