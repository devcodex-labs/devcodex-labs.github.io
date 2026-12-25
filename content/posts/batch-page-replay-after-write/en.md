---
id: "batch-page-replay-after-write"
slug: "batch-page-replay-after-write"
lang: "en"
title: "How do you replay a batch page after a write succeeds and progress is lost?"
summary: "Use Queuebit’s public receipt recovery exercise to connect stable snapshots, paging cursors, and business idempotency."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "agent-infrastructure"
tags: ["data","validation"]
projects: ["queuebit"]
featured: false
---

A background job generates receipts for a batch of historical orders. A worker writes the first receipt on a page, then exits before saving the page's progress. Its replacement can resume only from the last acknowledged cursor and may encounter the same item again. Reliable queue storage alone cannot eliminate this ordering. Recovery depends on reproducing the page inputs and letting the business writer recognize the same effect when it is attempted again.

The public Queuebit source was checked on December 25, 2026. The pinned public revision identifies itself as 0.0.5 and contains a Redis-backed batch runtime and receipt recovery exercise. Its `package.json` sets `private: true`, an npm publication restriction on that package. The GitHub source is publicly readable. The package on npm with the same name and version points to an earlier Git commit. The exercise described here uses a package built from the pinned public source. The matching number does not establish the npm package's API. The data and workload are the project's public synthetic example.

## A paging cursor needs a stable population

The example creates a snapshot in the business repository before submitting a Run, the persistent record of one batch execution. The snapshot fixes both membership and the input values that determine a receipt. Otherwise, a replay can see different members or revised historical amounts under the same cursor. A receipt already written can disagree with the value newly computed, and later pages can omit items. Storing an initial high-water ID is cheaper and can fix an upper bound, but still leaves deletions, backfills, and edits to account for. An immutable input or a versioned snapshot gives the restart a more direct contract.

The example pages by a stable increasing `sourceId`. The worker loads the page following the acknowledged cursor, applies `sink.putOnce` for each item, and returns `ctx.next` with the cursor for the next page only after processing the page. The final page completes according to the task contract. Per-item checkpoints reduce repeated work at the cost of more progress writes. Each item still has an interval between the external write and its checkpoint. Writing progress before producing the effect creates the opposite failure: a restart can skip a receipt that never existed.

**Figure 1 · A receipt exists ahead of the progress checkpoint.** Teaching sequence. Two successive workers use the same Run and snapshot. The stores share a lane. The message labels distinguish receipts from progress.

~~~mermaid
sequenceDiagram
  accTitle: Receipt write followed by a worker restart
  accDescr: The first worker saves a receipt and exits before the cursor advances. The replacement reads the old cursor, attempts the same receipt key, and advances progress after processing the page.
  participant W as Worker
  participant S as Stores
  Note over W: First worker
  W->>S: Save receipt
  S-->>W: Saved
  Note over W: Exits
  Note over W: New worker
  W->>S: Read old cursor
  W->>S: Retry receipt
  S-->>W: Already stored
  W->>S: Save new cursor
~~~

## Enforce idempotency where the effect happens

A receipt key can combine the snapshot and source-record identities. Implement the key with a unique constraint or an atomic conditional write. If the same key arrives with identical content, continue. If it produces different content, investigate a change in source data or program version. A check followed by an unconditional insert has a race. An external “processed” flag can also be split from the effect it describes. For an external service such as email, check whether it supports persistent idempotency keys. If it does not, adjust the notification protocol or be explicit about duplicates that users may see.

The completion callback is another external effect. A Run may succeed before delivery of a notification can be acknowledged. Give callbacks a stable event key and their own delivery record so an operator can tell completion from redelivery. The sample persists both receipts and notices in a business store. It does not establish that acknowledged writes survive a Redis failover. The candidate documents Redis 7.2+ and observable `noeviction`, while noting that asynchronous replication can lose acknowledged writes during failover. A production implementation needs its own failover and retention settings, callback budgets, and recovery exercise. Keep business deduplication records available for as long as those effects can be replayed.

## Inject a failure at the most informative point

On December 25, 2026, the public `npm run test:batch:docs:recovery` passed locally using Node.js 24.22.2 and Redis 7.2.11 on loopback. It packed the pinned source and installed the candidate in a separate consumer directory. The first worker exited after writing the first receipt durably and before recording progress. A new worker resumed the Run. The assertions expected six receipts, one completion notice, two write attempts for the first receipt, and at least one recovery. The test also type-checked the example. Those counts characterize the fixture. It did not use a production load, fail over Redis, or send a real notification.

The example snapshot has six source IDs, 1001 through 1006, and a default page size of two. From cursor zero the first page contains 1001 and 1002. The fault occurs after the first worker writes the receipt for 1001 but before it returns `ctx.next`. A replacement uses the same Run and starts at zero. It attempts 1001 again, processes 1002, and only then saves 1002 as the cursor. The source specifies the page inputs and fault point. The recovery test verifies the final outcomes.

| Observation | Test assertion |
| --- | --- |
| Receipt for source 1001 | Two write attempts |
| Business receipts for the snapshot | Six, each equal to its expected value |
| Completion | One durable notice and one reported delivery |
| Run | Succeeded, with at least one recovery |

The example builds its receipt key from `snapshotId` and `receiptId`, and scopes completion to the snapshot. That works when separate snapshots can legitimately produce separate receipts. If one order must have a unique receipt across snapshots, give the effect its own business identity and use snapshot identity to decide what to read. Check whether a broader key would merge legitimately separate operations. A single storage transaction could commit progress and the effect together when both live in the same store and are naturally atomic. The exercise targets the common case where they are not.

**Figure 2 · The persistent records used in recovery.** Conceptual view. Receipt and completion effects have their own stable keys. The Run cursor controls where scanning resumes.

~~~mermaid
flowchart TD
  accTitle: Persistent records used in batch recovery
  accDescr: A worker reads a snapshot, records receipts by business key, advances the Run cursor, and delivers completion under a separate event key.
  A["Snapshot and source order"] --> B["Worker processes pages"]
  B --> C["Business receipt keys"]
  B --> D["Run and progress cursor"]
  D -->|"Run completed"| E["Completion delivery"]
  E --> F["Notification event key"]
~~~

### Treat page size as a cost of failure

Estimate the slowest plausible page and the amount of repeated work after a failure just before its checkpoint. Larger pages reduce checkpoint frequency at the cost of more recalculation and business reads after interruption. Smaller pages add progress writes and scheduling round trips but cap the replay window. If items include slow external calls, inject failures at the start and end of a page and after callback delivery to see the different costs. A long-running callback also needs to cooperate with cancellation. A queue can record cancellation while an already-running handler is still capable of a later write, so the business destination still needs identity or version checks.

During recovery, examine progress under the original Run ID and compare the snapshot to the business results. If the snapshot has expired, decide whether the original business inputs can be recovered or a new operation is needed. Keeping every snapshot, receipt, and key has a retention cost. Plan when replay support ends and when its records are eligible for removal. A recovery record should identify the data generation, the last acknowledged progress, existing effects, and the owner of pending completion delivery.

To adapt the exercise, assign a stable output key and select a reproducible input. Interrupt the process immediately after an external write succeeds. Compare the cursor, the number of write attempts, the number of durable business records, and the number of completion notices after recovery. Add another fixture where the same key produces different content, and make sure it reaches a review path. Tune page size using the resulting costs of replay and checkpoint writes. The important question is which work was attempted twice, which effects ended up happening once, and where that difference was enforced.

- [Receipt recovery example at the pinned Queuebit revision](https://github.com/devcodex-labs/queuebit/blob/144d77c3247ab16946d4955f377b6d2807dab94f/examples/batch-v2/receipts/README.md)
- [Paging and receipt task implementation](https://github.com/devcodex-labs/queuebit/blob/144d77c3247ab16946d4955f377b6d2807dab94f/examples/batch-v2/receipt-task.mjs)
- [Packed consumer recovery test and assertions](https://github.com/devcodex-labs/queuebit/blob/144d77c3247ab16946d4955f377b6d2807dab94f/tests/batch/docs-recovery.spec.mjs)
- [Source candidate package contract](https://github.com/devcodex-labs/queuebit/blob/144d77c3247ab16946d4955f377b6d2807dab94f/package.json)
- [Six receipt fixture inputs and idempotency keys](https://github.com/devcodex-labs/queuebit/blob/144d77c3247ab16946d4955f377b6d2807dab94f/examples/batch-v2/receipt-domain.mjs)
- [npm package.json private field](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#private)

- [npm 0.0.5 distribution metadata](https://registry.npmjs.org/queuebit/0.0.5)
