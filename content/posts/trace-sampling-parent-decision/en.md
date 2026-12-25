---
id: "trace-sampling-parent-decision"
slug: "trace-sampling-parent-decision"
lang: "en"
title: "Why a downstream sampling ratio of 100% can still leave a trace incomplete"
summary: "Use the parent-based sampler in @devcodex/opentelemetry 2.2.0 to verify context propagation, root decisions, and tail sampling."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "agent-infrastructure"
tags: ["observability","validation"]
projects: ["opentelemetry"]
featured: false
---

An order gateway forwards requests to a worker service. While investigating a rare error, an engineer sets the worker's sampling ratio to 100 percent, but still cannot find its span for the request. The worker may have received the request and correctly inherited an upstream unsampled parent. The local setting is doing exactly what it was configured to do. The engineer expected it to mean “report every request that reaches this service.” This service chain is synthetic, with the public sampler configuration and a controlled SDK fixture providing evidence about the mechanism.

A distributed trace groups spans, each describing one operation. If a service extracts a valid parent from propagated context, the current operation belongs to an existing trace. A parent-based sampler delegates based on whether the parent is remote or local and whether it is sampled. A ratio sampler in the root position handles new traces without a parent. That arrangement helps a trace keep a coherent decision as it crosses services. It depends on context being propagated correctly and on compatible sampling policies.

## Find out whether the request took the root or parent branch

The public `@devcodex/opentelemetry@2.2.0` source constructs a `ParentBasedSampler` with `TraceIdRatioBasedSampler(ratio)` as its root when the plugin owns sampler selection. Configuration resolution can also leave the choice to the OpenTelemetry SDK, based on explicitly supplied ratios and environment settings. Troubleshooting should establish the effective configuration and what context reached the service. A displayed sampling ratio alone establishes neither the upstream parent's decision nor the health of the export pipeline. The analysis here concerns the usual parent-based branches in the plugin-selected sampler.

**Figure 1 · The decision at span start.** Conceptual diagram. The root ratio applies when there is no valid parent.

~~~mermaid
flowchart TD
  accTitle: How a parent-based sampler selects a branch
  accDescr: A valid parent directs the default decision using its sampled flag. A span without a valid parent uses the root ratio.
  A["Start span"] --> B{"Parent?"}
  B -->|"No"| C["Root ratio"]
  B -->|"Yes"| D{"Sampled?"}
  D -->|"Yes"| E["Keep"]
  D -->|"No"| F["Drop"]
  C ~~~ E
~~~

This also explains the reverse observation: a downstream root ratio of zero can still record a span whose upstream parent was sampled. A fixture supplied a fixed valid trace ID and two remote parent contexts differing in the sampled flag. Root ratios of both zero and one recorded and sampled the child with the sampled parent, and neither recorded the unsampled parent's child. Removing the parent made the two root decisions differ. The December 25, 2026 check invoked the sampler directly under Node.js 24.22.2 using `@opentelemetry/sdk-trace-base@2.12.2`. It tests that decision matrix. It does not exercise instrumentation, a network hop, batched export, the Collector, or storage.

| Incoming parent context | Root ratio 0 | Root ratio 1 |
| --- | --- | --- |
| No valid parent | Drop | Record and sample |
| Sampled remote parent | Record and sample | Record and sample |
| Unsampled remote parent | Drop | Drop |

The follow-up manually started two `reserve` spans with the same SDK. Only the remote parent's sampled flag differed. Both children kept the remote trace ID. The sampled child reached an in-memory exporter with its own span ID and the expected parent span ID. The unsampled child still had context that can be propagated, even though `isRecording()` was false and the exporter never saw it. Finding an ID in propagated context is insufficient evidence of a stored span.

There is a third SDK decision: record without sampling. A separate fixture forced `RECORD`, verified that `isRecording()` was true and the sampled flag was unset, then observed zero entries in the in-memory exporter attached to `SimpleSpanProcessor`. That deliberately configured behavior differs from the defaults in the parent matrix. Even when a span is recorded and sampled, an in-memory flush can only establish receipt by a local exporter. It does not exercise the production Collector or backend.

## An error-based policy needs spans that survive long enough

Head sampling happens at span start with the available context and attributes. It reduces what the process generates and sends. An error or long latency that becomes known only at the end cannot change a span that was discarded early. Tail sampling delays the decision until the Collector has received enough spans to evaluate evidence such as errors, duration, or selected attributes. Those spans have to reach the Collector in the first place. The spans of one trace also need to reach the decision-making instance. Account for the decision window, out-of-order arrivals, capacity, restarts, and late spans. A tail policy intended to keep errors can still miss one when the error-bearing span arrives after the decision.

**Figure 2 · The path from a recorded span to the backend.** Conceptual flow. The SDK decision and export path can be examined before looking at the Collector's retention policy.

~~~mermaid
flowchart TD
  accTitle: SDK sampling, export, and Collector selection
  accDescr: Check whether the span was recorded and sampled, then verify export and receipt. Received spans can be grouped by trace and evaluated by tail policy.
  A["Span ends"] --> B{"Recorded and sampled?"}
  B -->|"No"| C["Check sampling"]
  B -->|"Yes"| D["Check export"]
  D -->|"Received"| E["Group by trace"]
  D -->|"Missing"| F["Check pipeline"]
  E --> G["Collector tail policy"]
  C ~~~ D
~~~

Investigate a missing segment with counterexamples. Send a request with a sampled remote parent and inspect the inbound and downstream trace IDs and parent-span links. Send the same request with an unsampled parent, asserting that work still happens and telemetry follows policy. If every service starts a new trace, isolate the propagation failure. If spans exist locally and fail to arrive at the Collector, investigate the exporter, queue, and receiver. Use request metrics with suitable coverage for error rates and latency budgets. They have their own collection policy. If error investigation needs end-of-request facts, test tail sampling end to end under a data rate and retention policy you can afford.

### Build a probe that distinguishes three kinds of missing data

Observe three stages independently. First verify whether ingress extracted a valid parent and whether it has the sampled flag and an identifiable trace ID. Then use an in-process collector or controlled exporter in a test environment to inspect ended spans. This distinguishes a dropped span from a recorded span that leaves no exporter output. Finally query the Collector and backend with the same ID to account for batching, tail policy, and ingestion failures. Record a time window at each step, since batching delays visibility. A short-lived miss in the backend does not tell you what happened at the first two stages.

Use the same application work with a sampled parent, an unsampled parent, and no parent. The service can report the same business outcome for all three while the traces follow policy. If they all start new roots, check that the sender and receiver use compatible propagation and that the outbound operation actually receives the context. For public ingress, define how externally supplied sampling flags affect cost and policy. The experiment requires synthetic trace IDs and innocuous requests, without production request headers.

To exercise tail retention for slow operations, build a trace where an ingress span ends early and a delayed child reports an error afterwards. Vary the Collector's decision window and look for where the outcome changes, then measure the memory and delay cost of holding traces longer. The objective is to see whether completeness and budget hold together. A successful Collector response alone cannot establish complete trace arrival.

Before setting a service to sample everything, ask which result the team wants: retaining every new root it creates, honoring the ingress decision for the complete trace, or retaining observable errors after the work is done. Those goals point to root configuration, propagation policy, and the collection pipeline respectively. The distinction is easier to resolve in a test than in a production dashboard.

- [OpenTelemetry SDK specification for ParentBased sampling](https://opentelemetry.io/docs/specs/otel/trace/sdk/#parentbased)
- [OpenTelemetry head and tail sampling](https://opentelemetry.io/docs/concepts/sampling/)
- [Plugin 2.2.0 sampler setup](https://github.com/devcodex-labs/opentelemetry/blob/733b2c32bb30d9853aff71c7d1995c00e9be901b/src/core/sdk-start.ts)
- [Plugin configuration and environment resolution](https://github.com/devcodex-labs/opentelemetry/blob/733b2c32bb30d9853aff71c7d1995c00e9be901b/src/core/config.ts)
