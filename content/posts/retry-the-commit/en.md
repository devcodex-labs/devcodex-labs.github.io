---
id: "retry-the-commit"
slug: "retry-the-commit"
lang: "en"
title: "When a commit response is lost, what should you retry?"
summary: "Use monSQLize 4.0.1 to separate transaction-body retries, commit retries, and application reconciliation."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["data","validation"]
projects: ["monsqlize"]
featured: false
---

Suppose an inventory service receives a reservation request with an operation ID. It decreases available stock and records the reservation in a MongoDB transaction. The connection drops while the service is waiting for the commit response. The database might never have received the command, or it might have committed and lost the reply. If the application translates every exception into “reservation failed, submit again,” that innocent-looking instruction can create a second reservation. The inventory service here is a teaching example.

There are three possible units of retry: the transaction body, the commit command for that transaction, and the business operation the caller wants to complete. Rerunning the body means opening a fresh transactional attempt and reevaluating reads. Reissuing commit concerns the work already done in the original session. Retrying the business operation might bring a request to a different process with no access to that session. Collapsing these into one retry middleware loses the distinction precisely when an upstream timeout obscures what happened.

## Pick the unit based on where the failure occurred

In the monSQLize 4.0.1 source from December 19, 2026, the transaction manager handles retryable transient transaction failures and the commit implementation separately recognizes `UnknownTransactionCommitResult`. The MongoDB driver uses labels to communicate those semantics. An outer exception can wrap the original error, so the implementation walks its `cause` chain. The unknown-commit label takes precedence over a transient signal when the manager decides whether it can replay the business callback. A commit error classified as transient without the unknown-commit label can still lead to a body retry. Exhausting that budget reports the failure. For applications that use the MongoDB driver directly, responsibilities differ between its Convenient Transaction API and the lower-level Core API. Check the retry budget and error propagation contract for the API in use.

**Figure 1 · The body and commit have separate retry decisions.** Conceptual flow. The diagram shows the continuations. Retry only with budget left. Return a confirmed outcome and exit on a definitive rejection or error.

~~~mermaid
flowchart TD
  accTitle: Exit conditions for transaction retries
  accDescr: Retry the body only for a retryable error with budget left. Return on confirmed commit. Retry an unknown commit, then look up the operation when its budget runs out. Exit on a definitive error.
  A["Run body"] -->|"Done"| B["Commit"]
  A -->|"Transient"| A
  B -->|"Unknown"| C["Retry commit"]
  C -->|"Unresolved"| D["Look up ID"]
~~~

A transient error while reading contended stock can justify running the callback again. The second attempt must read the inventory and decide how much is available in its own transaction. A number calculated under the first attempt has no authority in the second. If the callback also sends email, charges an external account, or publishes to a broker, those effects survive outside MongoDB. An alternative is to persist the operation record and an event to be sent in the same database transaction, then have a separate dispatcher deliver the event. Consumers still need a stable event key to tolerate repeat delivery. An outbox adds dispatch state, backlog handling, and retention. A small synchronous service can start with operation IDs and durable results, adding a dispatcher when it has external effects to deliver.

## Give the caller a way to ask about the original attempt

Bind an operation ID to normalized business inputs, and store the ID and result under a unique constraint in the same transaction. A repeat with the same inputs can return that recorded result. Reusing the ID with a different SKU or quantity should produce a conflict. If the database is unavailable or the chosen read cannot yet see the result, return a pending outcome and tell the client how to check it again. Interpret a missing record in light of the read policy and the earlier operation's state. Re-enter execution under the same ID only when the application can safely do so under its read and write conditions. The uniqueness constraint prevents two successful records if the first attempt subsequently becomes visible. Keep operation records for as long as callers, proxies, or compensation jobs may retry.

monSQLize takes a conservative approach to affected cache entries. Confirmed commits invalidate them. An unresolved commit can also invalidate them while the original error is still reported. Refilling costs another read, while keeping an old value might conceal a write that did commit. Cache locks in this implementation are process-local and cross-instance invalidation is best effort. A read-after-write guarantee therefore needs an explicit read consistency and cache bypass policy for critical reads. The code also checks the transaction work deadline before commit and stops that timer when committing. The caller's deadline, the work budget, and driver commit limits each need their own interpretation.

**Figure 2 · One operation, two places to look.** Conceptual flow. The application reconciles against the durable business result and can discard and rebuild cached values.

~~~mermaid
flowchart TD
  accTitle: Looking up the result after a lost commit response
  accDescr: The service persists stock and the operation record together. After an uncertain response, it invalidates cache and looks up the original operation.
  A["Caller sends ID"] --> B["Write stock and ID"]
  B --> C["Send commit"]
  C -->|"Reply unknown"| D["Invalidate cache"]
  D --> E["Caller queries ID"]
  E --> F["Read business record"]
  F --> G["Result or pending"]
~~~

## Assert different counts for different failures

Public 4.0.1 tests use session doubles to make three discriminating assertions. A wrapped transient error invokes the callback twice. A wrapped unknown commit result invokes the callback once and commit twice. When commit keeps returning an unknown outcome, the marked cache entry is invalidated and the transaction does not record a successful rollback. The pinned tests document these cases. On December 25, 2026, I also ran controlled session doubles against the released 4.0.1 package on Node.js 24.22.2. They reproduced the two callback/commit cases and the unresolved outcome after three commit attempts, with no abort and the marked cache entry removed. Production behavior under replica-set failover, the selected write concern, and visibility under the application's read settings calls for a separate integration exercise.

Reduce the inventory case to one SKU. Operation `R-17` asks for three units from an initial stock of ten. The decrement and operation record share a transaction. The following outcomes are application acceptance criteria. The counts and cache behavior above came from session doubles. The stock figures below are teaching inputs.

| Interruption | Expected reservation outcome |
| --- | --- |
| First body read fails transiently. Another request leaves two units. | The second callback reads two and refuses `R-17`. No decrement for this operation. |
| The first commit response is lost after the write succeeds. | One decrement leaves seven. Report pending until lookup of `R-17` can return the original result. |
| The request is invalid, or stock is definitively insufficient. | End the attempt and report the rejection. A validation error consumes no retry budget. |
| The caller submits `R-17` again and asks for four units. | Reject the input mismatch. Stock stays at seven. |

A business refusal can abort the callback or be returned as an explicit rejection result. In the latter case, the wrapper can commit successfully even though the service made no reservation. Keep the transaction outcome separate from the application outcome in metrics and responses. Give a definitive refusal immediately, while an unresolved commit transfers responsibility to reconciliation.

For the teaching service, place a transient failure before the transaction body writes, then change the fixture's stock and check that the new attempt reads the new value. In a second test, discard the response after a successful commit and issue both a status lookup and a repeat under the original operation ID. Assert one operation record and one change in reserved inventory. If there is a notification, add a failure point between delivery and recording dispatch progress, then verify what the consumer does with a duplicate. A green return value says little about these differences. Count business callbacks, commit calls, and persisted effects independently.

### Assign ownership of the unresolved state

Give the caller a lookup by the same operation ID and say which outcomes permit automated resubmission. A gateway that gets no conclusive record can keep that ID, display a pending state, and leave reconciliation to a durable background job. A caller supplying a fresh ID is asking for a new reservation; identical inputs alone cannot establish that two business intents were the same. Escalate long-lived pending cases according to the product contract, recording what was observed and under which read policy. The lookup needs appropriate access, retention, and a durable link to the original request so it survives a process restart.

Overwriting a materialized view with a deterministic result behaves differently from adding or subtracting stock. In review, deliberately run the callback twice and inspect what the second attempt reads and which external effects it can repeat. Even if the callback is safe to repeat, the caller still needs a way to retrieve the result of the first commit, including when MongoDB has committed but a cached read would lag.

When designing an endpoint, mark the point at which durable effects may precede the response. Before that point, decide which work can be recalculated. After it, decide how someone can find the original attempt. A lookup by business identity gives callers a way to establish what happened before issuing another write.

- [monSQLize 4.0.1 transaction guide](https://github.com/devcodex-labs/monSQLize/blob/4107c5347b093c1943d34af0b77aad70a5f3aece/docs/en/transaction.md)
- [Commit and error classification source](https://github.com/devcodex-labs/monSQLize/blob/4107c5347b093c1943d34af0b77aad70a5f3aece/src/capabilities/transaction/index.ts)
- [Public transaction tests](https://github.com/devcodex-labs/monSQLize/blob/4107c5347b093c1943d34af0b77aad70a5f3aece/test/unit/transaction/transaction.test.ts)
- [MongoDB Node.js driver transaction errors](https://www.mongodb.com/docs/drivers/node/current/crud/transactions/#transaction-errors)
