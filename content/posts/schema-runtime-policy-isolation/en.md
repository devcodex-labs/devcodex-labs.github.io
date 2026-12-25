---
id: "schema-runtime-policy-isolation"
slug: "schema-runtime-policy-isolation"
lang: "en"
title: "How can two applications give the same validation rule different meanings?"
summary: "Use schema-dsl 3.0.5 runtime instances to own long-lived validation policies while keeping per-request options local."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["validation","data"]
projects: ["schema-dsl"]
featured: false
---

A Node.js plugin host starts two applications in one process. Both want to express a domain rule called `recordCode`. Application A accepts strings such as `A-12`. Application B accepts numbers of at least 10. If the host uses one mutable type registry, the load order and the first cache fill can influence results. The question is who owns the rules and state inside the process. The applications and codes here are synthetic.

Prefixing rule names by plugin can reduce naming collisions. That convention does not automatically scope translated messages, validator caches, or configuration lifecycle. Passing a policy through every validation call makes it explicit, but call sites can choose inconsistent combinations and repeat compilation. A runtime instance gives the host a dedicated owner for each policy and lets requests reuse it. It is a lightweight arrangement for trusted components in a shared process. A host running untrusted code still needs a suitable execution isolation mechanism.

## Keep policy and request preferences on their own schedules

In schema-dsl 3.0.5, `schema-dsl/runtime` exposes `createRuntime`. A runtime owns its type extensions, messages, pattern overrides, and relevant validator state. Compile `recordCode` with the intended runtime and validate against the resulting definition in that runtime. Default messages and custom types can belong to the application. A locale, message provider, or disabled coercion can follow an individual validation call. Mutating a process-wide locale for one request lets interleaved work see the wrong setting. Constructing a new registry and compiler for a single strict call discards state that the application can reuse.

**Figure 1 · The same rule name in two applications.** Conceptual diagram. Each runtime owns its rules and compiled validators. Per-call options stay with the caller.

~~~mermaid
flowchart TD
  accTitle: Two validation runtimes inside a plugin host
  accDescr: Applications A and B use the same rule name. Each instance compiles and validates its own meaning; request options apply only to that call.
  A["Application A request"] --> B["Runtime A · string code"]
  C["Application B request"] --> D["Runtime B · number code"]
  B --> E["A compiler and validator cache"]
  D --> F["B compiler and validator cache"]
~~~

The following teaching example uses the public 3.0.5 API. `coerce: false` makes the selected call for application B preserve its input type. Other calls retain their own defaults.

~~~javascript
import { createRuntime } from 'schema-dsl/runtime';

const a = createRuntime({
  types: { recordCode: { type: 'string', pattern: "^A-[0-9]+$" } }
});
const b = createRuntime({
  types: { recordCode: { type: 'number', minimum: 10 } }
});
try {
  console.log(a.validate(a.compile('recordCode'), 'A-12').valid);
  console.log(b.validate(b.compile('recordCode'), 'A-12',
    { coerce: false }).valid);
  console.log(b.validate(b.compile('recordCode'), 12).valid);
} finally {
  a.dispose();
  b.dispose();
}
~~~

Let the policy owner manage caches. If the host retains compiled schemas elsewhere, preserve which policy produced them. An old compiled definition embodies its original rule, even when a new runtime recognizes the same name. Version 3.0.5 exposes configuration replacement and cache clearing. During a quiet maintenance window, a host can drain requests and reconfigure the active instance. Where an operation spans multiple asynchronous steps and requests overlap, build and check a new instance first. Switch the reference used for new requests, then retire the previous instance once existing work finishes. Holding two generations briefly costs memory and makes a policy generation useful in diagnostic logs.

## Prove isolation with crossed inputs and a rollover

On December 25, 2026, a fixture using the released 3.0.5 asserted true, false, and true for the example above. Replacing only A's rule made it reject the old `A-12` code while B still accepted 12. Calling compile after disposal produced a disposed-runtime error. The repository's isolation tests also give two instances distinct meanings for one name while the global registry holds a third, Boolean meaning. For a host-level test, reverse startup order, prime both caches, and pause an asynchronous operation holding the prior instance as you switch. Then verify that new requests use the new policy and the retired instance is eventually unreferenced. The local fixture checks instance behavior. Production reload memory and execution security of third-party plugins were outside its scope.

A follow-up interleaving fixture used the same released package. Request A1 captured the old instance and paused on a promise before validation. The host changed the reference used for new work, then released A1. A moved from `A-digits` to `NEW-digits`, while application B still required a number. The reference swap is teaching host code. The library owns each instance's validation.

| Request and input | Local observation |
| --- | --- |
| Old A request, holding generation one, gets `A-12` | Accepted |
| New A request uses generation two with `A-12`, then `NEW-12` | Rejected, then accepted |
| B disables coercion and gets string `"12"`, then number `12` | Rejected, then accepted |
| Old request creates an error with `zh-CN` and then checks the default | Override is `zh-CN`. Default stays `en-US`. |

One counterexample hands the schema object compiled by A's first generation to the second runtime. That object still carries the old pattern, so `A-12` passed. If the host caches compilation outside the runtime, include the policy generation in the cache identity or hold the compiled object together with its owning instance. A rule name and the current runtime reference cannot establish which definition an older request used.

### Decide when a running operation can change policy

An import job that needs one consistent rule set can acquire a policy generation at startup and keep it for the whole batch. If the first attempt passed under one rule and a replay fails solely because policy changed mid-flight, the outcome is difficult to explain. Where the old rule must be withdrawn immediately, pause pending work and explicitly decide what to revalidate. Where older work can complete, record its policy generation with the result. The business rule selects the rollover behavior. The runtime supplies an object that can own a generation.

**Figure 2 · A policy rollover has two lifetimes.** Conceptual diagram. New work follows the switched reference. Old work keeps its captured one until it drains.

~~~mermaid
flowchart TD
  accTitle: Runtime references during validation policy rollover
  accDescr: Check the new instance before switching the default reference. New requests use the new instance. Existing operations keep the old one, which is disposed only after they drain.
  A["New checks pass"] --> B["Switch reference"]
  B --> C["New work: new policy"]
  B --> D["Old work: old policy"]
  D --> E["Old work drains"]
  E --> F["Dispose old runtime"]
  C ~~~ E
~~~

In reports and batch releases, record both the policy identity and the actual validation outcome. Identity alone proves nothing about an input. A common weak fixture first coerces its values and then checks that both runtimes return success. Coercion can hide the very policy difference the test is meant to surface. Use crossed valid and invalid inputs, explicitly assert the parsed type where applicable, and verify that errors come from the intended rule and message provider. Follow a request using the default locale with one that supplies an override, then check the default again. This probes both policy and request-local behavior without replicating an entire host process.

Choose the number of runtimes based on how many policies the application actually owns. Tenants that share rules and differ only by user language can pass the language per call. A tenant with genuinely independent rules and release cadence can have a separately retired instance. Rebuilding every time loses reusable compiler state. Retaining per-tenant instances without an eviction plan can grow resident memory. Track retired generations and active work to learn why obsolete policy is still in use. Once a validation outcome can be traced to a policy owner, a generation, and the options on that call, diagnosing a disagreement becomes a bounded task.

- [schema-dsl 3.0.5 release](https://github.com/devcodex-labs/schema-dsl/releases/tag/v3.0.5)
- [Runtime implementation](https://github.com/devcodex-labs/schema-dsl/blob/eec67d614845ed812757efa82f4bea1e30bf495c/src/core/SchemaDslRuntime.ts)
- [Runtime isolation tests](https://github.com/devcodex-labs/schema-dsl/blob/eec67d614845ed812757efa82f4bea1e30bf495c/test/unit/runtime-isolation.test.ts)
