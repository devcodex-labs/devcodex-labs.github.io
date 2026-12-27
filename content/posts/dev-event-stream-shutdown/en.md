---
id: "dev-event-stream-shutdown"
slug: "dev-event-stream-shutdown"
lang: "en"
title: "Which connections should a dev server end before restarting?"
summary: "A VextJS 2.2.4 case study on shutting down development events while letting application responses drain."
status: "published"
publishedAt: "2026-12-27"
author: "devcodex-labs"
category: "application-data"
tags: ["streaming", "observability"]
projects: ["vextjs"]
featured: false
---

Save a change to the development config and the worker has to give way to a replacement. Three requests may share its port at that moment. A browser is waiting for the next build notification, a debugging tool is waiting for a JSON result, and an export is writing its last chunk. If shutdown waits for every response to finish on its own, the build notification stream can wait indefinitely. If shutdown cuts every connection, the query and export may lose their results. The shutdown procedure needs to know who can finish each response.

VextJS 2.2.4 gives us a concrete example. Its development server uses Server-Sent Events (SSE) to send build and refresh notifications to browsers. The stream is still an active HTTP response and normally has no final message. When a configuration change triggers a cold restart, the development child process is replaced. The outgoing process can finish the notification streams it created and then use the regular graceful shutdown path for application work. This behavior shipped on December 27, 2026. The npm `latest` tag resolves to 2.2.4 at the time of writing. The source cited here is `440a209`, the commit referenced by the release tag.

## An open response has an owner and a reason to stay open

The development event bus creates and tracks its own `PassThrough` streams, so it can end those responses deliberately. A route handler finishes a response when its application work is done. An application might also use SSE for a finite stream that sends a few status records and ends. It shares the media type of the development notifications, but the application defines its completion condition. A sweep over every `text/event-stream` response would cut off the finite stream too. Tracking resources at their producer leaves the transport adapter free of application protocol decisions.

Node.js `server.close()` stops accepting new connections and closes idle ones under its documented rules. An open event response is still waiting to send data. Closing the listener does not tell its producer that it has finished. Giving shutdown a longer timeout cannot give an otherwise open-ended build stream a natural ending. At the other extreme, a forceful operation such as `closeAllConnections()` affects active HTTP connections. Reclaiming connections when a deadline expires and giving selected tool streams a clean end serve separate purposes.

**Figure 1 · The response owner determines how it ends.** Conceptual diagram. The event bus actively ends its own responses. Application work follows the regular shutdown path with a deadline.

~~~mermaid
flowchart TD
  accTitle: Finishing development events and application responses
  accDescr: The event bus ends only the streams it tracks. Ordinary HTTP and application streams remain under the regular shutdown contract and its shared deadline.
  Q{"Response owner?"}
  Q --> B["Dev event bus"]
  Q --> A["Application"]
  B --> C["End tool streams"]
  A --> D["Drain by deadline"]
~~~

## After closing old streams, account for subscriptions already in flight

When the development worker reaches resource cleanup, it closes the frontend event bus, calls application shutdown, and disposes of the compiler in that order. It first waits for current development operations and active reloads to settle. Receiving the restart signal therefore does not imply that every cleanup step immediately starts. The application shutdown deadline also does not measure the duration of the whole development restart. The event bus sets its closed flag, clears the most recent replayable notification, ends the streams it tracks, and clears the set. Later calls to publish return without sending events. The regular shutdown path still owns the remaining requests and hooks under its shared deadline.

A missing admission check can let a worker add a stream after clearing the set. The HTTP layer might have already received a request, while its handler starts just after the bus closes. In 2.2.4 that handler sends an SSE response containing the `retry: 500` line, which supplies a reconnect interval to a conforming client. It sets `Connection: close`, ends the response, and never adds that stream to the subscriber set. Closing the bus thus handles both the subscribers already tracked and the late requests that have reached the handler. New TCP connections made after the listener stops can fail before running that code.

This excerpt from the pinned handler shows the late response. The surrounding request match and subscriber bookkeeping are omitted.

~~~typescript
res
  .setHeader("Cache-Control", "no-store")
  .setHeader("Connection", closed ? "close" : "keep-alive")
  .setHeader("X-Accel-Buffering", "no")
  .stream(stream, "text/event-stream; charset=utf-8");

stream.write("retry: 500\n\n");
if (closed) stream.end();
~~~

**Figure 2 · A request may reach the handler after the old subscriptions have ended.** Synthetic sequence. One stream is already registered. The other request was received earlier and runs its handler after the bus closes.

~~~mermaid
sequenceDiagram
  accTitle: Ending existing and late development subscriptions
  accDescr: The client opens stream A. The dev worker closes the bus, and A ends. A different request already received by HTTP reaches the handler and gets a short response.
  participant W as Worker
  participant C as Client
  C->>W: Subscribe A
  C->>W: B received
  W->>W: Close bus
  W-->>C: A ends
  W->>W: Handle B
  W-->>C: B ends
  Note over W: Drain HTTP
~~~

## Verify the completed response as well as the replacement process

The public CLI integration test launches the framework on loopback. It changes the application name from `before` to `after` in the config and uses `/health` to check the name and process ID. It opens one development stream before the change, opens another on the replacement process, and sends the CLI `SIGTERM`. Both bodies finish with “retry: 500 followed by two newlines” and both read promises fulfill. The worker process IDs differ, the CLI exits with code zero, and a final request to the health route cannot connect. The fixture also reads an application-owned finite SSE route, `/finite`, and checks for “data: ready followed by two newlines.” It reads that route before triggering the restart. The assertion covers ordinary application SSE behavior, while overlapping business work requires a separate test.

A unit test makes the late arrival deterministic. It first calls the bus’s `close()`, then invokes the middleware directly. A response double captures the real Node stream the handler creates. The assertions verify `Connection: close`, zero registered clients, and a body that can be read to completion. That covers the narrow interval without guessing when a network request will reach the handler. The CLI and unit tests answer different questions. The CLI test observes worker replacement and network responses. The unit fixture fixes the ordering of the two events. A successful `200` proves only that a response has started. Reading its body to the end establishes the behavior the tests need.

A supplemental loopback experiment made that overlap explicit using the Native adapter and synthetic routes. It started an ordinary `/query`, confirmed that its handler had entered, then opened `/export` and read its first chunk, `data: first`. Both handlers waited at a test gate. After the CLI received `SIGTERM`, the development stream read finished while the CLI was still running and the query had yet to return. Releasing the gate yielded `{"status":"done"}` from the query and `data: last` followed by end-of-body from the export. The CLI then exited with code zero. This checks finishing during shutdown, and gives a counterexample to any rule that closes streams based solely on media type.

Use an isolated checkout of the release commit to run the public tests below. The local checks used the lockfile, Node.js 24.22.2, and npm 11.19.1. All four event-bus cases passed, as did the five CLI cases for Native, Hono, Fastify, Express, and Koa. The supplemental Native test also passed. It used a build of that same source and exercised the controlled overlap on one adapter.

~~~bash
npm ci --ignore-scripts
npm run build
npm test -- test/unit/frontend-runtime.test.ts \
  -t "frontend dev event bus"
npm test -- test/integration/dev-owner.test.ts \
  -t "finishes dev SSE"
~~~

## Decide what your shutdown can promise

When adopting this pattern, start by giving each long-lived producer an explicit close handle. A service with finite HTTP responses may need only its existing graceful drain and a deadline. If you add a persistent hot-reload connection, give its producer a closed state that governs both existing resources and admission. Make “the bus is closed,” “subscriber count is zero,” “both bodies finished,” and “the replacement worker is ready” separate assertions. Keep the final connection count and the outcome of the response reads separate in diagnostics. That makes it possible to distinguish working business requests, an untracked tool stream, and a replacement that is still starting. Add a synthetic handler that never gets released to test the deadline and timeout path separately. Losing a response at the deadline tells the client about delivery. Whether an application operation committed needs evidence from the application itself.

A long-lived application stream still needs its own policy for final state, migration hints, or a fresh snapshot after reconnect. If it outlasts the deadline, the host applies its supported timeout path. Retaining and replaying business events is a separate protocol decision. The evidence here covers development notifications with a known owner, a loopback cold restart, and synthetic application output. It does not measure public proxies, browser reconnect timing, slow clients, or continuity across a production rollout.

- [VextJS 2.2.4 release](https://github.com/devcodex-labs/vextjs/releases/tag/v2.2.4)
- [npm 2.2.4 version metadata](https://registry.npmjs.org/vextjs/2.2.4)
- [Development event bus source](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/src/frontend/runtime/dev-events.ts)
- [Development worker shutdown order](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/src/lib/dev/dev-bootstrap.ts#L1226-L1256)
- [Application-wide shutdown deadline](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/src/lib/app.ts#L556-L635)
- [CLI regression across five adapters](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/test/integration/dev-owner.test.ts#L72-L208)
- [Subscription arriving after bus closure](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/test/unit/frontend-runtime.test.ts#L463-L489)
- [Node.js HTTP shutdown contract](https://nodejs.org/download/release/v24.22.2/docs/api/http.html#serverclosecallback)
- [WHATWG SSE reconnection interval](https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation)
