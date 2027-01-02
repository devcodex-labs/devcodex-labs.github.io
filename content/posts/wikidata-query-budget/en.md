---
id: "wikidata-query-budget"
slug: "wikidata-query-budget"
lang: "en"
title: "What should a geographic query do first on a fixed deadline?"
summary: "World Regions 1.0.5 separates candidate discovery, scope coverage, and hydration. Its public tests show how to reduce work while checking the answers."
status: "published"
publishedAt: "2027-01-02"
author: "devcodex-labs"
category: "application-data"
tags: ["data", "validation"]
projects: ["world-regions"]
featured: false
---

An address picker shows five cities. The user may change the search before the first page appears. If the backend fetches the names, types, parents, and aliases of every candidate in a country before slicing out those five, the first response bears the cost of reading the entire list. Returning the first five names has a different cost. A namesake might belong to another country, or a city might lack the path evidence that would make it eligible for selection.

World Regions 1.0.5 provides a case that can be checked against public code and tests. A lookup has three questions to answer. Which candidates still need to be discovered? Which have enough evidence to appear on this page? How much of the requested scope has actually been checked? A cache hit or a successful HTTP response can answer part of that. Treat it as the answer to all three and the optimization can quietly turn into an incorrect empty result.

## Fresh records can still miss the next match

A text search first checks for an applicable local scope, such as the list of cities in a given country. The fetch timestamp describes the records already in hand. Coverage also depends on whether enumeration finished, whether the scope is still valid, and whether candidates in it have unloaded aliases. A record can have a fresh primary name and an administrative role, yet lack the alias the user typed. In that case a local empty result does not establish that the name has no match.

On the first page of an online search with incomplete coverage, the library can discover candidates through Wikidata and merge them with local matches. Discovery returns a bounded set of IDs from the upstream search. What happens next depends on each entity. The library can reuse a fresh canonical record. A missing or stale entity, or an old ID that redirects, needs a read. When only aliases are missing, an `info|aliases` request can fill that gap. Names, roles, and scope still have to be checked, with path validation where membership requires it. Ordinary search can retain an unverified match as unselectable, while a list of selectable options requires membership evidence. Offline consumers can use the data they have and surface any coverage limits.

One public fixture puts all these cases into a single query. It supplies a reusable candidate, a candidate with incomplete aliases, and stale, redirected, and missing IDs. Two matching searches issued concurrently result in one discovery request, one call to hydrate the three IDs that need entity data, and one alias request. The reusable record keeps its write ticket. A subsequent search fetches only the candidate that still arrives under its old ID. Those assertions catch both unnecessary reloading and a false negative caused by filtering an entity before its aliases have been loaded. [Search and coverage implementation](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/regions.cjs#L745-L823) · [Public search fixture](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L11-L51)

**Figure 1 · Coverage decides how the first page finds candidates.** A valid, complete local scope with its aliases loaded can answer locally. Incomplete online scopes use discovery and selective hydration. The new candidates still go through membership checks.

~~~mermaid
flowchart TD
  accTitle: First-page search coverage and selective hydration
  accDescr: Check whether the scope and its aliases are complete. Otherwise an online first page discovers IDs, reuses or hydrates entities, and checks membership.
  A["Scope and aliases"] -->|Complete| B["Local matches"]
  A -->|Incomplete, online| C["Discover IDs"]
  C --> D["Reuse or hydrate"]
  D --> E["Check membership"]
  B --> E
  E --> F["Page and coverage"]
~~~

## Hydrate a small page and check consistency when continuing

A nationally scoped list sorted by ID can start with a small prefix. In 1.0.5, a first load without a forced refresh or a parent scope, with fewer than twenty items requested and ID ordering, uses a candidate batch size of `max(limit × 2, 16)`. The query can read one candidate beyond that batch to detect a continuation. It hydrates the current batch. Membership and role filters might leave too few options, in which case the library limits how many additional loads it attempts. In the public fixture, the five-item page starts by discovering and hydrating sixteen candidates. Collecting the full range with five-item and twenty-item pages produces the same ordered sequence without duplicates.

This depends on a stable order. Candidates after an ID prefix cannot sort ahead of displayed ones as long as the upstream prefix stays consistent. A continuation reads the old IDs and their revisions again and compares them to the stored prefix. A changed revision or a redirect during hydration can also produce `CURSOR_INVALID`. The client should open a new list. Deep pages thus incur repeated reads of the prefix, and upstream edits can invalidate a cursor. Display-name ordering poses a different problem because an unseen name might sort before the first page. When that prevents safe continuation, 1.0.5 can stop with `SCOPE_TOO_BROAD`. A missing cursor alone cannot establish coverage. Check `meta.coverage` and `meta.reason` to tell a complete empty result from insufficient evidence, a scope with no applicable level, or enumeration that has stopped short. [Pagination logic](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/regions.cjs#L648-L714) · [Prefix and revision validation](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/wikidata.cjs#L679-L725) · [Pagination assertions](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L112-L140)

Discovery also has work it can avoid. A nested region query starts with the selected ancestor, while a city-state query anchors candidates to the country. Candidate scope and selectable membership are checked separately. The upstream query can answer which entities are worth inspecting without putting cross-level membership checks and every output field into the same operation. A discovery boundary that truncates enumeration still leaves the scope incomplete.

## Leave time for the full read before trying a projection

The listing path can try a SPARQL projection after it has candidate IDs. It asks for a subset of fields. A projection can time out, and a successful HTTP response can still contain a truncated field list. The code checks field counts, watches for revision mismatches, and avoids replacing more complete alias data with a newer partial projection. Wikidata's entity API handles unresolved IDs. That fallback cannot start after the outer deadline expires. Each projection batch receives at most half the time remaining when it starts, capped at 3.6 seconds. Across multiple batches, that leaves no guarantee of half the original budget.

**Figure 2 · The full read shares the original deadline.** A truncated projection, a failed attempt, or inconsistent revisions can leave gaps for entity reads. Once the outer deadline has expired, the operation stops.

~~~mermaid
sequenceDiagram
  accTitle: Projection and entity fallback within one deadline
  accDescr: The hydrator gives the projection a shorter deadline. It uses the entity API for unresolved IDs if the outer deadline still permits a call.
  participant H as Hydrator
  participant W as Wikidata
  H->>W: SPARQL subset
  W-->>H: Rows or failure
  Note over H: Check fields and revision
  alt Time left and gaps
    H->>W: Full entities for gaps
    W-->>H: Entity records
  else Outer deadline expired
    Note over H: Stop
  end
~~~

Two local tests exercise the different parts of the budget. The projection fixture sets a 600 ms parent deadline. A stub returns a usable projected row and a truncated one. The projection must see at most 300 ms, and the full read must see more time and receive only the truncated row's ID. The scope discovery fixture replaces both `fetch` and the monotonic clock. With a 10,000 ms parent budget, the first attempt gets 7,000 ms for both the nested-region and city-state cases. After a simulated 6,900 ms response, hydration still sees 3,100 ms. These numbers are fixture inputs and clock assertions. They tell us about deadline allocation, with no measurement of Wikidata server response time. The public test suite at the pinned revision passed all 123 tests in a local Node 24.22.2 rerun. [Projection and fallback](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/wikidata.cjs#L504-L539) · [Projection fixture](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L142-L164) · [Simulated discovery fixture](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L188-L219)

If most production projections fall back, compare them with going straight to the entity API. The direct read saves a round trip and may cost more bytes or fetch data that could have been reused. A larger outer timeout can improve completion for some requests at the cost of more queued work, more obsolete interactive requests, and slower feedback when an upstream is failing. Cancel obsolete requests at the entry point and record remaining time and fallback reasons by stage. Products that need complete data offline or over very broad scopes still need explicit preload and a way to check its completeness.

## Start from equivalent cache states and compare the answers

The public live workflow compares the npm 1.0.4 package with the pinned revision on Ubuntu and Windows. The script sets up independent SQLite paths for each version, round, and scenario, uses the same setup and query steps, and alternates version order. It measures first opens, warm reads in the same instance, post-reopen queries, and offline reuse separately. For example, both versions perform the same Sha Tin search before checking the ISO selection constraint. If the baseline uses a database already populated by search and the candidate starts empty, a count of entity requests mixes cache history with code changes. Matching local setup still leaves upstream cache, network, and scheduling differences.

The script records request counts, decoded bytes, whether response bodies were read to completion, and constraints on candidates, coverage, and continuation. Both public jobs succeeded. The script checks results for cases that succeeded in both versions and permits baseline failures to be recorded. The run cannot establish production latency percentiles, worldwide coverage, or the same speedup on each platform. To reuse the method, choose a small public case with a plausible wrong match. Test a fresh but incomplete cache and a successful projection with a missing field, repeat from equivalent cache states, and record answers alongside costs. Fewer requests are easier to interpret once the test shows whether they eliminated duplicate reads or removed candidates and evidence the user needed. [Live comparison script](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/live-performance.cjs) · [Public run on both platforms](https://github.com/devcodex-labs/world-regions/actions/runs/53154679262)
