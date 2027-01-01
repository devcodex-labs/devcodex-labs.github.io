---
id: "transaction-drain-before-session-end"
slug: "transaction-drain-before-session-end"
lang: "en"
title: "Why can a failed transaction callback still need its MongoDB session?"
summary: "Use monSQLize 4.0.2’s connection-pool and cursor tests to distinguish queue cancellation, draining in-flight work, and rolling back."
status: "published"
publishedAt: "2027-01-01"
author: "devcodex-labs"
category: "application-data"
tags: ["data", "review"]
projects: ["monsqlize"]
featured: false
---

Consider an inventory reservation. The transaction callback passes an update to the driver, which is still waiting to check out a connection. An unrelated validation then fails and the caller gets a rejection. What happens to the waiting update if the error path immediately ends the session? The driver may have accepted the update without sending any command to MongoDB yet. The cleanup code needs to know when that work settles before it can safely roll back.

This is why a failed `Promise.all` cannot determine the session’s lifetime. The first rejection settles the aggregate promise. Other work that has already started can continue. In this database-free teaching example, the first log sees unfinished work. Opening the gate lets that work run afterward.

```js
const gate = Promise.withResolvers()
let finished = false
const work = gate.promise.then(() => { finished = true })
await Promise.all([work, Promise.reject(new Error('validation'))]).catch(() => {})
console.log(finished) // false
gate.resolve()
await work
console.log(finished) // true
```

monSQLize 4.0.2 makes that gap part of the session lifecycle. Its tests expose the gap through the connection pool, driver command events, and a separate reader. This article follows what cleanup has to wait for. If a commit was already sent and its acknowledgement was lost, see the [earlier article on retrying a commit](/blog/retry-the-commit/).

## Separate work the library can still withdraw

When shutdown starts, the library stops admitting managed reads and writes. It can propagate a stop signal to queues it controls, for example a count request still waiting in the application queue. A useful test checks both the rejection and the absence of a late command after the queue starts moving again. A rejection alone would miss a task that continues after the caller received an error.

Once an operation enters the driver, it counts as in flight even if it is waiting for a connection. In 4.0.2, the wrapper increments a counter before calling the operation and decrements it in `finally`. Either a success or a rejection can unblock cleanup. Abort closes admission, waits for the counter to reach zero, closes registered cursors, and invokes driver rollback. An explicit `end()` also releases the session. Counting only transmitted database commands would miss the time between entering the driver and obtaining a connection.

Manual `commit()` takes a different path. While work is in flight and the work deadline is still valid, it rejects with `INVALID_OPERATION` instead of queuing a premature commit. The caller has to await the operations it needs, inspect their results, and decide whether to commit or abandon the transaction. The automatic `withTransaction()` wrapper similarly relies on callers awaiting their work. A callback that returns early or hands work to a background task leaves the wrapper without a way to infer which business operations the caller intended to include.

**Figure 1 · The shutdown path for a transaction that can still roll back.** Close admission, cancel eligible queued work, drain driver calls, then close active cursors and roll back. Session end also releases the session.

~~~mermaid
flowchart TD
  accTitle: Rollback and session teardown lifecycle
  accDescr: Close admission, cancel queued work, drain driver calls, close cursors and roll back. Session end also releases the session.
  A["abort() / end()"] --> S["Stop new work"]
  S --> Q["Cancel queue"]
  Q --> W["Drain driver"]
  W --> C["Close cursors"]
  C --> R["Rollback"]
  R -->|On end| E["Release session"]
~~~

## Reproduce the difference in the connection pool

The public fixture sets the pool size to one and holds that connection with a change stream’s `getMore`. It starts a transaction write and waits for the driver’s connection-checkout event. A separate connection sees no change in the counter. A manual commit at this point must reject with the pending-work error. The test then lets the request occupying the pool finish and lets the transaction abort.

The driver trace distinguishes the behaviors. The fixture requires the transactional `update` to precede `abortTransaction`, with the transaction flag on both. A new read on the separate connection still returns zero. Checking only the final value would also pass if the update had never reached MongoDB. Checking only command order would leave the persisted result untested. Together these assertions show that the update obtained a connection, ran inside the original transaction, and was rolled back.

A second fixture holds the application’s count queue, submits a regular count and a synchronous pagination total, then ends the transaction. It checks that the queue clears and that releasing the original blocker does not produce a count command. The fixtures distinguish two waiting states. One operation already belongs to the driver and must be drained. The other still belongs to a queue that can withdraw it.

**Figure 2 · The order observed in the one-connection fixture.** This is a simplified sequence. A separate connection checks the final value without taking a slot in the pool under test.

~~~mermaid
sequenceDiagram
  accTitle: Update and rollback in a one-connection pool
  accDescr: A getMore holds the connection. The write waits for checkout. Manual commit rejects. Abort waits for the update to settle before sending rollback.
  participant T as Caller
  participant X as Tx and driver
  Note over X: Pool busy
  T->>X: update()
  Note over X: Wait for slot
  T->>X: commit()
  X-->>T: Busy error
  T->>X: abort()
  X->>X: Update settles
  X->>X: Rollback
~~~

## A paused stream can still own a cursor

A streaming read can yield its first record and pause while the consumer does other work. There is no pending `next()` at that point, yet the stream still owns an active cursor. The release tracks these separately. Each pull counts as in-flight work. On first consumption, the stream registers a cursor close function. A stream that never starts remains lazy, and a later attempt to consume it through the ended managed transaction fails the admission check.

The public integration fixture opens a regular read stream and an aggregated page stream, then pauses both after their first batch. It records two server cursor IDs and exercises commit, abort, and session end. In each case, the first `killCursors` completes before the second starts. The transaction-ending command follows both. Tests with a fake session make close functions throw or reject and check that later cursors still close and that the primary commit error is preserved. The tradeoff is that multiple slow closes can add to teardown time sequentially. If a streaming workload exceeds a short transaction’s budget, consider a narrower read or a different read path that can still provide the consistency the application needs.

## Verify failures and deadlines independently

The public fixtures were built and run from the commit tagged v4.0.2 on Linux with Node.js 24.22.2. All 14 transaction integration tests passed on a one-node MongoDB 7.0.37 replica set, along with 22 transaction unit tests. The integration tests observe MongoDB commands and independent reads. Deterministic doubles cover cursor close failures and an unknown commit result. In the latter case, the tests inject repeated unknown-commit labels and check conservative cache invalidation, the absence of a claimed rollback, and no replay of the business callback. Invalidating cache entries prevents continued use of potentially stale data. It does not tell a caller whether the write committed.

Give application tests separate observations for whether new work is rejected after shutdown starts, whether queued work sends a command, whether rollback follows in-flight work, and whether the session is released once. Start simple transactions with sequential `await`. The MongoDB Node.js driver does not support parallel operations within one transaction. Adding `allSettled` to cleanup can wait for the promises the caller already has. It cannot prevent later admissions or account for application queues and paused cursors the caller has not registered. Admission, operation tracking, and resource registration establish separate properties.

There is also a race after commit starts. Shutdown must let the commit settle before releasing the session. Expiry of the work deadline gives no verdict on that commit. A public unit test holds the fake session’s commit open while submitting duplicate commit, abort, and end calls. Before the first commit settles, the test sees one commit call and zero rollbacks or session releases. Releasing the commit leaves a committed transaction and exactly one session release. The wrapper can enforce that order. When the commit result stays unknown, the caller still needs the identity of the original request and a way to look up its outcome. Recording the request failure and the eventual session release as separate events helps distinguish query execution, driver waiting, and resource cleanup.

The work deadline and the cleanup budget are distinct. In this release, `timeout` covers pre-commit work and its timer stops when commit starts. Driver calls can remain blocked, and server commit limits and caller wait budgets have separate settings. A real deployment should measure pool checkout, transaction work, and teardown independently, especially with slow networks, multiple cursors, or driver work that outlives the caller’s deadline. These targeted fixtures verify ordering. They do not measure production latency or failover behavior.

- [monSQLize v4.0.2 release](https://github.com/devcodex-labs/monSQLize/releases/tag/v4.0.2)
- [Version-pinned transaction guide](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/docs/en/transaction.md)
- [Transaction admission, teardown, and commit implementation](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/src/capabilities/transaction/index.ts)
- [Managed stream and cursor implementation](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/src/adapters/mongodb/queries/managed-cursor.ts)
- [Connection-pool, queue, and cursor integration fixtures](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/test/integration/transaction/transaction.test.ts)
- [Fake-session and unknown-commit tests](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/test/unit/transaction/transaction.test.ts)
- [Public CI for the release commit](https://github.com/devcodex-labs/monSQLize/actions/runs/53101957319)
- [MongoDB Node.js driver transaction guide](https://www.mongodb.com/docs/drivers/node/current/crud/transactions/)
