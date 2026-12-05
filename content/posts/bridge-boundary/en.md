---
id: "bridge-boundary"
slug: "bridge-boundary"
lang: "en"
title: "Where ChatGPT control stops and local execution starts"
summary: "A control plane should convey requests, approval state and evidence while leaving execution authority local."
status: "published"
publishedAt: "2026-12-05"
author: "devcodex-labs"
category: "ai-engineering"
tags: ["review","routing"]
projects: ["codex-bridge"]
series: "system-boundaries"
seriesOrder: 3
featured: false
---
## Separate the user-visible control path

A conversation can carry intent, status, approval requests and review. The workspace still contains the authoritative files and the tool process that can change them. The design question is which component may grant execution authority and which component can only forward a request.

In Codex Bridge v1.0.0, ChatGPT reaches the local Codex App Server through the authorized private Connector, its Tunnel and the Bridge. One trusted local operator manages the connection. Chats sharing the Connector also share its trust boundary. Thread and Turn IDs associate requests and results within that connection.

## Distinguish the procedure from its output

| Boundary | Useful evidence |
| --- | --- |
| A workspace was selected | The Thread's exact canonical `cwd` matches a configured `allowedRoots` entry. Native Codex enforces the task sandbox |
| A check was requested | The local command ran and its exit status was captured |
| A human approval is needed | The card shows the proposed action. Allow requires separate confirmation in the local Bridge console and revalidation before forwarding |
| The task has completed | The returned result identifies the files and checks that changed |

A receipt tied to the Thread and Turn records what the Bridge received or forwarded. Use the local command result or resulting file to verify execution. If configured, native Codex automatic review can handle eligible approval requests.

## Keep the connection credentials where they are used

The published setup requires an existing authorized private Connector and Tunnel. The user enters the Tunnel credentials in the local setup path. A useful public design description can explain the handshake and its narrow responsibility without sharing credential values, personal paths or unpublished workspace content.

One practical consequence is that a read-only review and a write task should be distinguishable at each step. If a session reconnects, use the saved request and evidence to recover what actually happened before proposing another write.

## Verify local readiness and remote reachability separately

With the Codex CLI installed and signed in locally, review the Bridge configuration and run `codex-bridge start`. Run `codex-bridge doctor` in a second PowerShell. If you pass an explicit `--config` to start, pass the same file to doctor. Compare the reported sandbox and authorized directories with the task scope, then check readiness through the existing ChatGPT Connector.

After readiness succeeds, a separately authorized read-only task can return the fixed marker `BRIDGE-HELLO`. Match the completed native Turn to a trusted local tool result that contains the marker and the observed exit status. The marker in a chat reply alone does not verify that the local tool ran.

## Sources

- [Public documentation at 2113369bfb87](https://github.com/devcodex-labs/codex-bridge/blob/2113369bfb87c681b3c18ab853098c8c5f63118f/README.md)
- [v1.0.0 connection trust, directory scope and approval behavior](https://github.com/devcodex-labs/codex-bridge/blob/2113369bfb87c681b3c18ab853098c8c5f63118f/docs/architecture.md#L27-L53)
- [GitHub v1.0.0](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.0.0)
