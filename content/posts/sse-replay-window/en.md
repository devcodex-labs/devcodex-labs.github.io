---
id: "sse-replay-window"
slug: "sse-replay-window"
lang: "en"
title: "An SSE connection reopens. Which events did the client miss?"
summary: "Use ssekify’s bounded replay window to design cursors, gap detection, and snapshot recovery for a live UI."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["streaming","data"]
projects: ["ssekify"]
featured: false
---

A task page displays queued, processing, and completed states over Server-Sent Events (SSE). A user closes their laptop. On return, the browser reconnects successfully, yet the page stays on processing. There are two questions to answer: whether a connection is usable right now, and whether any events are missing between the last applied version and the current state. Switching instances, evicting buffers, and staying offline for long periods all expose the difference.

The WHATWG `EventSource` standard gives reconnects a transport mechanism. The server sends an `id` in the event stream, and the browser can carry its remembered ID back in the `Last-Event-ID` header. That ID is maintained by the streaming protocol. The application still has to track which events it applied to its own state. A newly constructed `EventSource` instance also does not inherit the previous object's private cursor. Observe connection health and application progress separately. For an ephemeral display, refreshing a snapshot can be inexpensive. When every event matters to downstream work, define a retention and recovery contract.

## A bounded buffer handles short, recognizable gaps

The public ssekify 0.1.6 implementation keeps a per-user buffer of recent frames with IDs. When registering a connection, it reads the supplied cursor from the request on the response and searches for an exact match. It replays the subsequent frames if it finds the ID. If that frame has been evicted, the replay function returns without sending missed events. Options also bound retention by user inactivity and the number of users retained. Memory provides a small and inexpensive window. A long disconnection or a new instance needs a different source of history. Redis pub/sub can distribute live events, but subscribing to a channel does not give a node a full replayable history. A shared durable log is a different commitment.

**Figure 1 · The library decides which frames, if any, it can replay.** Conceptual flow. A missing cursor and a cursor at the most recent frame can both yield no replay.

~~~mermaid
flowchart TD
  accTitle: Local cursor lookup in ssekify
  accDescr: Find the connection cursor in the local buffer. A match replays later frames if present. A miss sends no gap notification.
  A["Look up cursor"] --> B{"Found?"}
  B -->|"Yes"| C["Replay later frames"]
  B -->|"No"| D["No replay"]
  C -->|"At end"| D
~~~

This matters when the task has already finished. Suppose the page applied version 2 before going offline, the task is now at version 8, and no further progress events will occur. Neither `open` nor a future sequence gap proves that the page is synchronized. A lightweight policy fetches versioned state on every reconnect. An application protocol can instead acknowledge the resume result or current version, request a snapshot when necessary, and define what happens when the acknowledgment never arrives. The library's replay buffer provides no such business acknowledgment.

Give each tracked topic an application sequence or version produced by the owner of that state. An SSE frame ID can carry that same value, or the transport and application can use separate identifiers. A multiplexed connection also needs a documented cursor scope. It can carry a stream-wide cursor plus per-topic versions, or use distinct streams. A gap in a stream-wide number viewed from one topic can be perfectly normal if the intervening events belong to another topic. The client can discard already applied events and request a refresh when incremental application loses continuity. “Next number plus one” is valid only if the business sequence is guaranteed contiguous for that subscription. Otherwise, use an explicit resume result or predecessor version.

## Join live updates to a versioned snapshot

One design subscribes first and waits for the application to acknowledge that live delivery for the topic is active. The client then requests a snapshot and buffers incoming changes within a limit. Once snapshot version V arrives, the client discards changes already covered and checks that the remaining changes join at V. A lagging snapshot store needs an application-defined version precondition or a durable replay source that can subscribe after the snapshot version. Timestamps on two independent endpoints leave the update between them unaccounted for.

Place a test barrier between subscription readiness and the snapshot response. With snapshot version 8 and buffer `[8, 9, 9]`, discard the covered event and duplicate, applying version 9 once. A buffer containing only `[10]` is missing version 9 and triggers resynchronization. A buffer overflow also invalidates the attempt even when the remaining suffix appears continuous. This example assumes a contiguous business sequence for a single topic and a common version coordinate. The revision exercised these three pure application cases and also confirmed that an empty buffer can install version 8 directly.

Observe connectivity and replay coverage independently. Heartbeats help with idle connections through intermediaries. They do not persist business events. A slow client may also trigger write backpressure, where Node asks the producer to wait for its buffer to drain. Use a bounded queue and define what recovery follows a drop or disconnect. A display of only the latest state can realign using snapshots. If individual events must be retained, use a durable log with a replay cursor and let SSE serve live delivery. Track connection lifetime, replay hits and misses, application version lag, and recovery time as distinct signals.

### Use an instance switch to test whether the client caught up

Sticky routing can increase the odds of hitting a node's in-memory replay window on short reconnects. A dead node still exercises the recovery path. A shared durable log permits cross-instance recovery, with write and retention costs and a protocol for communicating an expired cursor. Test both against the same practical question: after the browser is gone for a minute and reconnects to an arbitrary instance, is the connection icon simply green, or has the page caught up to the server's version? Read and assert the version rather than treating an EventSource `open` event as synchronized state.

**Figure 2 · An update arrives while the snapshot is in flight.** Teaching sequence. After the app acknowledges subscription readiness, the page requests a snapshot. A later version can arrive before that response.

~~~mermaid
sequenceDiagram
  accTitle: Joining snapshot and updates after subscription readiness
  accDescr: The page receives an application readiness signal before requesting a snapshot. It buffers version nine, installs snapshot eight, then applies nine. On overflow it resynchronizes.
  participant P as Page
  participant S as App
  S-->>P: Stream ready
  P->>S: Get snapshot
  S-->>P: Buffer v9
  S-->>P: Snapshot v8
  Note over P: Install v8, apply v9
~~~

Give different test clients different last versions and deliver both a duplicate and an obsolete event. Assert that the UI never regresses. A simple “state changed” event can prompt a refresh, while a “progress plus one” delta depends much more on cursor discipline and deduplication. For historical audit, let the service own an authoritative record independent of the browser delivery session.

On December 25, 2026, a Node.js 24.22.2 fixture drove the installed ssekify 0.1.6 through a response double. With two frames retained, it sent frames 1, 2, and 3 to one user. A new connection carrying cursor 2 received event 3. A connection carrying cursor 1 received no replay frame. The assertion counted event IDs, so handshake fields and heartbeats did not count as replay. This confirms the library's registration and retention behavior for the fixture. It did not exercise a browser, load balancer, idle proxy, or slow network throughput. Use a staging path containing those pieces to exercise forced disconnects, instance switches, evicted windows, and duplicate events.

| Cursor sent to library | Observed replay after sending `1, 2, 3` into a two-frame buffer |
| --- | --- |
| `2` | Frame `3` |
| `1` | No replayed event frame |
| `3` | No replayed event frame |

The follow-up added the third row. The two empty replay results represent different conditions: the cursor was evicted, or it already points to the last retained frame.

A sharper review question than “does the client reconnect?” is this: if the client leaves at version 2 and returns at version 8 but the server retains only versions 7 and 8, what tells the page to reload? The answer helps decide whether a bounded window will suffice or a durable log is warranted.

- [WHATWG SSE and Last-Event-ID](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-last-event-id-header)
- [ssekify 0.1.6 connection and replay source](https://github.com/devcodex-labs/ssekify/blob/a86c6a52e4b077215aae1e2adcd83a40d86770d8/lib/index.js)
- [ssekify replay buffer and connection documentation](https://github.com/devcodex-labs/ssekify/blob/a86c6a52e4b077215aae1e2adcd83a40d86770d8/README.md)
- [Node.js 24.22.2 HTTP write contract](https://nodejs.org/download/release/v24.22.2/docs/api/http.html#responsewritechunk-encoding-callback)
