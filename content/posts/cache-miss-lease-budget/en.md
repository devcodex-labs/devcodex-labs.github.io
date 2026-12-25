---
id: "cache-miss-lease-budget"
slug: "cache-miss-lease-budget"
lang: "en"
title: "On a cache miss, who loads the data and who waits?"
summary: "Read cache-hub 2.2.5’s lease path to reason about coalescing, wait budgets, and refilling after ownership changes."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["caching","data"]
projects: ["cachehub"]
featured: false
---

A public catalog page caches a list that is relatively expensive to compute. After deployment, multiple instances ask for the same entry before it has been filled. Sending every request to the origin repeats the same work. A temporary lease can give one caller the first chance to load and fill the value. The hard design decision is what to do when that caller never fills the cache. How long can the others wait? When the budget runs out, should they read the origin themselves or fail explicitly? Those options put pressure on different parts of the system.

The case here is the public implementation of cache-hub 2.2.5. Read-through caching means the application requests a value and the library loads it only if the cache misses. A lease coordinates attempts to fill it. Loading a catalog twice can be acceptable. Operations such as decrementing stock or sending notifications require their own durable identity and consistency guarantees.

## Share a load locally and coordinate across processes separately

Plain `readThrough` checks the cache and then shares an in-flight promise by key within the loaded module. `readThroughWithLease` also coalesces there before attempting to acquire a lease. The local path shares a computation, while the cross-process path polls the cache and may try to take over. Different cache instances can still share a promise under the same key inside the module. The key must identify the source, query inputs, and any context that changes the response, with every caller interpreting the same key as the same value type. Awaiting a shared promise from a second cache instance does not cause the second cache to be populated.

The cache uses `undefined` as its miss signal. If the application can represent a legitimate empty result as `null`, choose an appropriate negative-cache lifetime for it. If “lookup failed,” “there is no record,” and “skip filling the cache” all share one representation, a waiter cannot distinguish a real empty answer from a reason to load again. Keep the clocks distinct too: cache TTL says how long a value is reusable, while lease TTL governs temporary ownership of the fill. A caller's wait budget needs room for cache I/O and any fallback. A polling interval on its own provides no latency guarantee.

**Figure 1 · Where a miss goes.** Conceptual flow. Lease ownership admits the caller to the fill path. A fallback load serves that invocation.

~~~mermaid
flowchart TD
  accTitle: Lease acquisition and fallback on a miss
  accDescr: Try a lease on miss. Without it, poll for a cached value, try the lease once again, then apply the fallback policy.
  A["Cache miss"] --> B{"Lease?"}
  B -->|"Yes"| C["Recheck, then load"]
  B -->|"No"| D["Poll cache"]
  D -->|"Hit"| E["Return value"]
  D -->|"Timeout"| F{"Lease retry?"}
  F -->|"Yes"| C
  F -->|"No"| G["Load or throw"]
~~~

## Check ownership again before refilling

The owner reads the cache again to account for a value filled since its initial miss. If it needs to load and gets a usable result, this version attempts to renew the lease before writing the cache. Lost ownership still permits returning that result to the current caller. Cleanup attempts to release the lease. The Redis implementation acquires ownership conditionally with an expiry, and checks the owner token when renewing or releasing it. Renewal and the cache write are distinct operations. The protocol is suited to reducing duplicate loads. A workload that must exclude stale writes across pauses and failover needs the destination to enforce a version or monotonic ownership token as part of the write. That increases cost and calls for support from the storage system.

A caller without a lease first waits for a cached value, then tries once more to acquire a lease. If it still cannot, the default fallback invokes the loader and returns its result without writing the cache. `onLeaseTimeout: "throw"` fails instead. Direct loading helps when cache coordination is slow, but a cohort of callers whose waits expire together may hit the origin at once. If origin capacity is scarce, failing or degrading within a fixed budget can control the queue. Track expired waits, direct loads, origin traffic, and request latency independently. A useful-looking aggregate hit ratio can hide a short flood of fallback reads.

### Follow one catalog key through the wait budget

Take `catalog:summer:zh` and a teaching timeline. Instance A misses and acquires a 100 ms lease at 0 ms. Instance B arrives at 10 ms and gives polling a 40 ms budget. If A fills at 30 ms, B can return the value on its next check, with one origin load across both calls. If A will only fill at 70 ms, B can run out of polling time at about 50 ms while A's lease is still valid. A second acquisition can fail. The default lets B load directly without filling the cache. `throw` lets B exit and gives the application a chance to serve a previous value. The timeline omits cache I/O and scheduling. `waitForOwnerMs` budgets polling. It cannot cancel backend I/O already in flight or bound a fallback load.

| Workload | Policy to consider | Cost |
| --- | --- | --- |
| Catalog allows brief staleness | Serve old data and coalesce refresh | Bound staleness and handle refresh errors |
| Fresh reads, origin has headroom | Limited wait and capped fallback | Reserve origin capacity for fallback |
| Origin near saturation | Fail or degrade within budget | More visible failures or missing data |
| Older writes must never win | Atomic version check at the destination | Write condition and conflict handling |

Renewal establishes ownership at the moment it occurs. This implementation's `cache.set` consumes no monotonic fencing token, so the storage operation cannot order writers by lease generation. The final row requires a separate write contract when correctness depends on that ordering. An ordinary catalog read-through can use the lease to reduce repeated computation.

## Change ownership deliberately in the test

On December 25, 2026, a Node.js 24.22.2 fixture drove the released cache-hub 2.2.5 `readThroughWithLease` with deterministic cache and lease doubles. A successful renewal permitted one fill. When renewal returned false, the caller still got the catalog value, there were zero cache writes, and cleanup invoked release once. When neither acquisition succeeded, the default returned the result of a direct load without a cache write, while the explicit throw policy rejected. The fixture establishes branch behavior and write counts with synthetic inputs. It does not measure Redis RTT, several processes contending for the same origin, or failover. The repository's read-through and Redis lease tests offer further cases for an integration test.

A follow-up fixture paused the first loader while a second call with the same key entered the same Node.js module. Both got `catalog`, with one acquisition, one load, and one fill. A lease double that threw confirmed two more outcomes: a cache hit never called it, while its acquisition failure on a miss reached the caller. The local coalescing check offers no multi-process exclusion guarantee.

**Figure 2 · The result and the fill follow separate decisions.** Conceptual flow. A successful load can serve its caller even if it no longer qualifies to populate the shared cache.

~~~mermaid
flowchart TD
  accTitle: What the original owner does after loading
  accDescr: Loading errors propagate. A successful owner checks renewal before attempting a fill, then returns the loaded value either way.
  A["Load value"] -->|"Failed"| B["Report load error"]
  A -->|"Usable value"| C{"Lease renewed?"}
  C -->|"Yes"| D["Attempt cache fill"]
  C -->|"No"| E["Return loaded value"]
  D --> E
~~~

### Reserve part of the deadline for fallback

Allocate time for the initial cache read, the coordination wait, and a possible origin request. If the page has a strict response deadline, work backward from a realistic database request budget to decide how long to poll. Overload can use an existing failure response or a stale result selected by the caller. Extending both timers occupies request slots for longer and can make recovery slower. A lease that is too short can expire during an otherwise normal fetch and invite a second owner. Observe the actual distribution of load times and consider it together with coordination latency and the source's budget.

Test an often-missed case: a cache hit while the lease store is unavailable. In this implementation the cached value returns before lease acquisition. On a miss, an exception thrown by the lease store differs from the controlled path where two attempts acquire no lease and waiting runs out. The default fallback is for the latter. An application that deliberately degrades on lease-store errors should put that path under the same origin concurrency and deadline policy.

Start with the capacity constraint. In a single process with a short-lived cache, sharing the in-flight promise is easy to verify and avoids extra coordination I/O. Add cross-process leases when duplicate reads are observable and waiting still fits the caller's latency budget. If the product can show an older result, another option is to serve it while coalescing background refresh, with a defined maximum age. Catalog items, suggestions, and reports can have different stale budgets. Balances and access decisions need their consistency requirements settled first. Use three scenarios in a load rehearsal: a timely owner, a wait that outlasts the budget, and an owner that pauses and resumes. The origin's measured headroom should help decide the fallback policy.

- [cache-hub 2.2.5 read-through implementation](https://github.com/devcodex-labs/cacheHub/blob/f86c89c9352aed4632e0425b28eb701f3859d586/src/read-through.ts)
- [Redis lease implementation](https://github.com/devcodex-labs/cacheHub/blob/f86c89c9352aed4632e0425b28eb701f3859d586/src/redis-lease.ts)
- [Read-through tests](https://github.com/devcodex-labs/cacheHub/blob/f86c89c9352aed4632e0425b28eb701f3859d586/test/unit/read-through.test.ts)
- [Redis lock validity and failure assumptions](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)
