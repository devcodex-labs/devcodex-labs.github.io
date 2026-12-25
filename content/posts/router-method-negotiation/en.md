---
id: "router-method-negotiation"
slug: "router-method-negotiation"
lang: "en"
title: "What should an HTTP adapter check between 404 and 405?"
summary: "Use route-core 0.0.8 to reason about method buckets, overlapping paths, Allow, and host policy for HEAD and OPTIONS."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["routing","validation"]
projects: ["route-core"]
featured: false
---

A reports API has `GET /reports/latest` and `POST /reports/:id`. A new engineer expects the static path to own every use of `/reports/latest`. The router might instead match a POST on that path as a parameter route whose ID is `latest`. A subsequent DELETE needs a response that reflects which methods the effective resource supports. Treating “static beats dynamic” as a universal rule can change observable API semantics when the HTTP adapter changes.

Use route-core 0.0.8 to examine a narrow question: how do a candidate handler, a method lookup for the path, and host policy become a predictable HTTP response? The library matches independently of transport. `find(method, pathname)` returns a registered handler index and parameters. The host writes the response, chooses middleware, and decides which automatic methods it supports. For a service exposing only explicitly registered methods, the adapter can remain small while making ownership of defaults visible.

## Static precedence has method scope

This release checks the bucket for the requested method first. Within a method it prioritizes static paths, pattern segments, plain parameters, then wildcards. `ANY` is a fallback when a concrete method has no match. The sample's GET matches its static route ahead of `/reports/:id`. The POST bucket has no static registration, so the parameter route handles it. If `latest` is a reserved identifier in the product, express that reservation in the route table or domain constraints. Conversely, an adapter that globally selects a path before inspecting its method can produce a different POST response from the same declarations. Treat that as an explicit compatibility decision during migration.

**Figure 1 · The host turns matcher results into HTTP decisions.** Teaching diagram. Each step only runs if the previous one has not sent a response. The measurements below cover the resulting responses.

~~~mermaid
flowchart TD
  accTitle: Method negotiation in the teaching host
  accDescr: Reject an unimplemented method with 501. Try a concrete method and then ANY. On a miss try automatic HEAD, then query path methods for 404, automatic OPTIONS, or 405.
  A["Method support"] -->|"Implemented"| B["Concrete, then ANY"]
  A -->|"No"| X["501"]
  B -->|"Miss"| C["Try auto HEAD"]
  C -->|"Still a miss"| D["Look up path methods"]
  D -->|"None"| E["404"]
  D -->|"Available"| F["Auto OPTIONS or 405"]
  X ~~~ C
~~~

The teaching snippet uses the public 0.0.8 API and leaves out the HTTP host. `allowed` provides the methods matching the path. For a supported method disallowed on an existing target, RFC 9110 requires `Allow` on a 405 response. Host-provided automatic methods and resource policy can also affect what belongs in that header. Methods unimplemented by the server as a whole have a separate 501 meaning. A route miss describes the outcome of this lookup.

~~~javascript
import { createRouter } from 'route-core';

const router = createRouter();
router.add('GET', '/reports/:id', 0);
router.add('GET', '/reports/latest', 1);
router.add('POST', '/reports/:id', 2);

console.log(router.find('GET', '/reports/latest')?.storeId);
console.log(router.find('POST', '/reports/latest')?.storeId);
console.log(router.allowed('/reports/latest'));
~~~

## Give HEAD, OPTIONS, and 405 one coherent host policy

A host might serve HEAD via a GET handler and suppress the body, or provide a dedicated low-cost handler. If it enables automatic HEAD, method negotiation and `Allow` should account for it. Test its status and applicable headers against GET to keep the handlers consistent. OPTIONS may also be owned by the host, both for browser preflight and for general capability queries. CORS permissions depend on the origin and application policy. An `Allow` value cannot grant cross-origin access. With an `ANY` route, decide which methods it truly serves and check the handler's middleware, formats, and errors. A catch-all can otherwise turn a registration mistake into an unrelated-looking application response.

If an adapter owns URL parsing or trailing-slash normalization, give handler lookup and the methods query the same normalized input. Otherwise GET might match after normalization while DELETE yields a 404 under the raw path. Keep the interpretation of path parameters consistent with the upstream framework too, including whether the router receives an original pathname or a rewritten one. Add a query string and a trailing slash to a fixture to verify the selected policy. For this migration question, HTTP tests that assert status, headers, handler identity, and response body teach you more than a benchmark of matcher throughput.

### Turn method negotiation into a migration matrix

Ask the API owner to define expected outcomes before comparing implementations. In the teaching service, GET explicitly checks for the static handler. POST on the same literal path needs a product decision about whether `latest` is a legal report identifier. For DELETE, compare `Allow` as a set rather than incidental ordering. Check an unknown resource for 404 and exercise a synthetic extension method for the host's unimplemented-method policy. Test both settings for automatic HEAD and verify the actual response body. Enable and disable a narrowly scoped ANY registration to check that it is consulted after concrete method matching. This matrix gives each discrepancy a likely owner: matcher, host policy, or handler.

An API can also define which resources are visible outside a given authorization context. That is a host or business decision. Computing `allowed` in a separate pipeline against a different resource view can yield an inconsistent public response. Test the contract with synthetic identities and make sure the same caller gets coherent treatment for the same resource.

At the adapter boundary, resolve a pathname once with the chosen platform parser and pass it to `find` and, on a miss, `allowed`. For diagnostics, record the route template and HTTP method. Raw paths and query values tend to create high-cardinality labels. A template groups comparable requests, and recording the actual and allowed methods makes a migration-related spike in 405 responses easier to interpret.

### Connect lookup to a loopback HTTP response

The first check used the three registrations above with Node.js 24.22.2 and route-core 0.0.8. The follow-up added `ANY /status` and exercised a teaching Node HTTP host listening on loopback. It first checks which methods the server implements. In `find`, the library tries the concrete method before ANY. On a miss, HEAD can use the GET handler and send only headers. For remaining requests, no path methods means 404. On a known path, the host handles OPTIONS with 204 when no handler matched, while other disallowed methods get 405. In this fixture, the 204 and 405 share an `Allow` set that includes the host's automatic HEAD and OPTIONS.

Rows that list only a method use `/reports/latest`.

| Loopback request | Observed response |
| --- | --- |
| `GET` | 200 · static handler 1 |
| `POST` | 200 · parameter handler 2 |
| `HEAD` | 200 · handler 1 · zero body bytes |
| `OPTIONS` | 204 · `Allow: GET, HEAD, OPTIONS, POST` |
| `DELETE` | 405 · same `Allow` set |
| `GET /missing` | 404 |
| `PUT /status` | 200 · ANY handler 3 |
| `TRACE` | 501 · unimplemented by this host |

In this fixture, concrete or ANY matches take precedence over automatic handling. If a service wants its generic OPTIONS or HEAD handler to win before ANY, encode and test that order with overlapping registrations. The results establish the behavior of this host plus the matcher. Middleware order, framework defaults, and CORS preflight still need checks against the adapter that will ship.

- [route-core 0.0.8 routing and precedence documentation](https://github.com/devcodex-labs/route-core/blob/7430650677a661ffc64bfd4e6f9cb97f62bfe2bc/README.md)
- [Public router tests](https://github.com/devcodex-labs/route-core/blob/7430650677a661ffc64bfd4e6f9cb97f62bfe2bc/test/router.test.mjs)
- [RFC 9110 on 405, HEAD, and OPTIONS](https://www.rfc-editor.org/rfc/rfc9110.html#name-405-method-not-allowed)
