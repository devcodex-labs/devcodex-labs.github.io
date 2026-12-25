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

**Figure 1 · Two paths after a reconnect.** Conceptual diagram. Replay starts after a recognizable cursor. A missing cursor or a gap in business state leads to snapshot recovery.

~~~mermaid
flowchart TD
  accTitle: Replay and recovery after an SSE reconnect
  accDescr: On reconnect, replay frames after a retained cursor. Fetch a snapshot if the cursor is missing or an application gap is detected.
  A["Connection restored"] --> B{"Usable cursor?"}
  B -->|"Still retained"| C["Replay later frames"]
  B -->|"Evicted or another node"| D["Fetch business snapshot"]
  C -->|"Application gap"| D
  C -->|"Contiguous"| E["Continue applying events"]
  D -->|"Install snapshot and version"| E
~~~

Give each tracked topic an application sequence or version produced by the owner of that state. An SSE frame ID can carry that same value, or the transport and application can use separate identifiers. A multiplexed connection also needs a documented cursor scope. It can carry a stream-wide cursor plus per-topic versions, or use distinct streams. A gap in a stream-wide number viewed from one topic can be perfectly normal if the intervening events belong to another topic. The client can discard already applied events and request a refresh when incremental application loses continuity. “Next number plus one” is valid only if the business sequence is guaranteed contiguous for that subscription. Otherwise, use an explicit resume result or predecessor version.

## Join live updates to a versioned snapshot

In a teaching design, first load a task snapshot with a version V, both on initial load and when a gap is discovered. Temporarily collect events while the snapshot is being loaded. Once it is installed, apply eligible events after V using the topic's continuity rule. If the buffer is insufficient or its sequence still does not join, abandon this attempt and fetch a consistent view again. A service with a shared durable log can instead offer subscription after a particular snapshot version. If snapshots and logs live in different systems, specify the coordinate they share. Adding timestamps to both endpoints does not establish the fate of an update that arrives between the two calls. For a good test, use a barrier to place an event exactly between snapshot and subscription and compare the final UI state to the server.

Observe connectivity and replay coverage independently. Heartbeats help with idle connections through intermediaries. They do not persist business events. A slow client may also trigger write backpressure, where Node asks the producer to wait for its buffer to drain. Use a bounded queue and define what recovery follows a drop or disconnect. A display of only the latest state can realign using snapshots. If individual events must be retained, use a durable log with a replay cursor and let SSE serve live delivery. Track connection lifetime, replay hits and misses, application version lag, and recovery time as distinct signals.

### Use an instance switch to test whether the client caught up

Sticky routing can increase the odds of hitting a node's in-memory replay window on short reconnects. A dead node still exercises the recovery path. A shared durable log permits cross-instance recovery, with write and retention costs and a protocol for communicating an expired cursor. Test both against the same practical question: after the browser is gone for a minute and reconnects to an arbitrary instance, is the connection icon simply green, or has the page caught up to the server's version? Read and assert the version rather than treating an EventSource `open` event as synchronized state.

**Figure 2 · Joining a snapshot to the live stream.** Conceptual flow. An explicit version anchors the updates buffered during recovery.

~~~mermaid
flowchart TD
  accTitle: Joining live updates to a versioned snapshot
  accDescr: Buffer updates while loading the snapshot. Install version V, then discard covered updates and apply valid successors.
  A["Request snapshot"] --> B["Buffer live events"]
  B --> C["Receive snapshot V"]
  C --> D["Install version V"]
  D --> E["Discard covered events"]
  E --> F["Apply later events"]
~~~

Give different test clients different last versions and deliver both a duplicate and an obsolete event. Assert that the UI never regresses. A simple “state changed” event can prompt a refresh, while a “progress plus one” delta depends much more on cursor discipline and deduplication. For historical audit, let the service own an authoritative record independent of the browser delivery session.

On December 25, 2026, a Node.js 24.22.2 fixture drove the installed ssekify 0.1.6 through a response double. With two frames retained, it sent frames 1, 2, and 3 to one user. A new connection carrying cursor 2 received event 3. A connection carrying cursor 1 received no replay frame. The assertion counted event IDs, so handshake fields and heartbeats did not count as replay. This confirms the library's registration and retention behavior for the fixture. It did not exercise a browser, load balancer, idle proxy, or slow network throughput. Use a staging path containing those pieces to exercise forced disconnects, instance switches, evicted windows, and duplicate events.

A sharper review question than “does the client reconnect?” is this: if the client leaves at version 2 and returns at version 8 but the server retains only versions 7 and 8, what tells the page to reload? The answer helps decide whether a bounded window will suffice or a durable log is warranted.

- [WHATWG SSE and Last-Event-ID](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-last-event-id-header)
- [ssekify 0.1.6 connection and replay source](https://github.com/devcodex-labs/ssekify/blob/a86c6a52e4b077215aae1e2adcd83a40d86770d8/lib/index.js)
- [ssekify replay buffer and connection documentation](https://github.com/devcodex-labs/ssekify/blob/a86c6a52e4b077215aae1e2adcd83a40d86770d8/README.md)
- [Node.js 24.22.2 HTTP write contract](https://nodejs.org/download/release/v24.22.2/docs/api/http.html#responsewritechunk-encoding-callback)
