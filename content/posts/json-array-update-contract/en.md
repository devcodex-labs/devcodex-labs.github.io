---
id: "json-array-update-contract"
slug: "json-array-update-contract"
lang: "en"
title: "Migrating JSON array updates starts with deciding which elements change"
summary: "Compare PostgreSQL JSONB and MongoDB on one order fixture to pin down element matching, updates, and index semantics."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["data","validation"]
projects: ["monsqlize"]
featured: false
---

Suppose an order service needs to mark every open line with SKU A as held. The original store uses MongoDB and the replacement uses PostgreSQL JSONB to preserve the document shape. The field names and endpoint can stay the same. The migration hinges on a narrower question: if an order contains two matching A lines, how many change? Should the order be selected if its only A line is done and its only open line belongs to B? A test with a one-element array can miss both cases.

The public monSQLize 4.0.1 project uses MongoDB as its production runtime. This article uses native database APIs to isolate the semantics. Teams can use the same fixture against their own storage adapters. The synthetic contract is to preserve array order, change every line that jointly meets the two conditions, and leave everything else alone.

## Select the document and select its elements separately

Order one has `A/done` and `B/open`. Order two has two `A/open` lines and one `B/open`. In MongoDB, separate dotted predicates for `lines.sku = A` and `lines.state = open` match order one: the database can find the two facts in different elements. `$elemMatch` binds the two predicates to a single element. The outer query can use that to select eligible orders. An `arrayFilters` expression still has to say which elements to change inside each selected order. Either half of the operation can encode the wrong predicate independently.

**Table 1 · Both complete line arrays.** Cells list `sku/state` in index order. These are fixture inputs and the results read back locally after the update.

| ID | Before | Read back on both stores |
| --- | --- | --- |
| 1 | `A/done`, `B/open` | `A/done`, `B/open` |
| 2 | `A/open`, `A/open`, `B/open` | `A/held`, `A/held`, `B/open` |

The separate dotted predicates select `[1, 2]` in MongoDB. Binding the predicates to one element leaves only `[2]` for MongoDB `$elemMatch` and PostgreSQL `@>`. MongoDB reports one modified document. Reading the array back identifies the two changed lines. Assert selection and the final array independently to catch an update that qualifies the correct order but rewrites the wrong lines.

In MongoDB 8.0, the following update targets a known order ID. `$[line]` applies to every element that matches the array filter. The reported modification count counts documents. Read the resulting array to determine how many lines changed.

~~~javascript
db.orders.updateOne(
  { _id: 2, lines: { $elemMatch: { sku: "A", state: "open" } } },
  { $set: { "lines.$[line].state": "held" } },
  { arrayFilters: [{ "line.sku": "A", "line.state": "open" }] }
);
~~~

In PostgreSQL, `@>` tests JSONB containment. Put the two properties in the same object in the right-hand array to preserve their binding. Containment itself says nothing about order or duplicate counts. The SQL below expands the current array and reaggregates it in ordinal order. `jsonb_set` changes an individual line and replaces the array in the document. It assumes a table `orders(id, doc)` and an array of objects on eligible rows.

~~~sql
UPDATE orders
SET doc = jsonb_set(doc, '{lines}', (
  SELECT jsonb_agg(
    CASE WHEN line @> '{"sku":"A","state":"open"}'
         THEN jsonb_set(line, '{state}', '"held"')
         ELSE line END ORDER BY pos)
  FROM jsonb_array_elements(doc -> 'lines')
       WITH ORDINALITY AS x(line, pos)
))
WHERE id = 2
  AND doc @> '{"lines":[{"sku":"A","state":"open"}]}'
RETURNING doc;
~~~

An ordinal path passed directly to `jsonb_set` makes sense when the requirement is positional, such as changing the first display slot. For order lines with business identities, an index found by a client may refer to a different line by the time it writes. Recompute from the row being updated, or verify the prior view with a version condition. Another trap is the `create_if_missing` argument: earlier path steps still have to exist. Applying `{lines,0,state}` to an empty document leaves it empty. Decide explicitly what happens to missing paths, empty arrays, SQL NULL, JSON null, and scalar values. The example's eligibility predicate filters documents without the desired element. A general-purpose transformation still needs a shape policy.

### Decide what to do with each input shape

A follow-up check ran `doc @> '{"lines":[{"sku":"A","state":"open"}]}'` on five shapes in the same PGlite 0.6.4 environment. `{}`, `{"lines":[]}`, `{"lines":null}`, and `{"lines":7}` returned `false`. SQL `NULL` returned SQL `NULL`. Those outcomes all filter out a row in a `WHERE` clause, but they describe different inputs. SQL `NULL` is an additional expression fixture. The example's table can still declare `doc NOT NULL`.

A migration can skip a valid array with no matching lines, flag a field with the wrong type, and create missing paths only where product rules permit. `jsonb_array_elements` expects an array. Code that generalizes the example to transform every document should enforce that type at the transformation and explicitly handle an empty array. `jsonb_agg` over zero rows yields SQL `NULL`, so it will not construct an empty array by itself. The MongoDB example likewise qualifies eligible documents before updating them. Both are bounded writes against a known shape. A backfill for malformed records needs a separate shape policy.

## Index the predicate and test the write independently

PostgreSQL GIN can support containment queries. The default `jsonb_ops` class supports a broader operator set, while `jsonb_path_ops` supports containment and specified JSONPath operators. Choose based on the actual predicates. If the common query targets `doc -> 'lines'`, consider an index on that expression. MongoDB multikey indexes index array elements. Under the right conditions, `$elemMatch` lets the planner combine applicable bounds. Indexes help find candidates. The update still evaluates its element predicate, and the JSONB aggregation still needs its order clause. Query plans, index maintenance cost, and write amplification deserve measurements on the actual workload.

On December 25, 2026, the same fixture ran on PGlite 0.6.4 with its embedded PostgreSQL 19.0 engine and on a local MongoDB 8.0.16 server. The PostgreSQL side ran in-process without a standalone PostgreSQL server. The separate MongoDB predicates selected both orders, the bound predicate selected only order two, and the update modified one document. Both databases produced `held, held, open` on the second order, and PostgreSQL left the missing-parent fixture unchanged. These are semantic checks of small fixtures. They did not cover concurrent writes, index selection, or latency. During a migration, capture full before-and-after arrays on both stores and add fixtures for the supported shapes and failure cases.

**Figure 1 · Both stores make two decisions.** Conceptual diagram. Document eligibility narrows the candidates. The transform still has to express the element predicate.

~~~mermaid
flowchart TD
  accTitle: From order qualification to element update
  accDescr: PostgreSQL selects with containment and aggregates the transformed array in order. MongoDB selects with same-element matching and targets elements with an array filter.
  A["Qualify order"] --> B["JSONB containment"]
  A --> C["MongoDB same-element query"]
  B --> D["Reaggregate in original order"]
  C --> E["Apply array filter"]
  D --> F["Compare final elements"]
  E --> F
~~~

### Add repeat, concurrency, and missing-target cases

Give each line a stable `lineId` and compare its before-and-after fields. This proves both that every matching line changed and that order and unrelated fields survived. Try updating a line that does not exist. The API needs an explicit choice among reporting absence, returning a no-op, and inserting a new line. Do not delegate that product decision to an operator's upsert default. Repeating the teaching update with the same `open` precondition naturally skips lines it already marked held. To test API idempotency, also assert what the replay reports to the caller.

For a concurrency exercise, start two reservations for the same open line from the same business view. If the API promises one transition, verify the recorded holder, the second caller's response, and the final database state. If disjoint edits to A and B may run together, assert that both survive. Exercise a version conflict deliberately if that is the application's mechanism. Where a client submits a numeric array position, swap two elements between its read and write. These cases pin the behavior the migration actually needs rather than relying on a generic modified-document count.

If lines change independently, need their own uniqueness constraints, or must be queried across orders, a relational line table deserves consideration. It makes the constraint and update target explicit at the cost of joins or aggregation for document reads. If the embedded design fits, write the portable contract as an assertion: every element satisfying both conditions changes, and the other elements retain their values and order. Implement and test that contract using the native operation in each store.

- [PostgreSQL 19 JSON functions and operators](https://www.postgresql.org/docs/19/functions-json.html)
- [PostgreSQL 19 JSONB containment and indexing](https://www.postgresql.org/docs/19/datatype-json.html)
- [MongoDB 8.0 same-element matching](https://www.mongodb.com/docs/v8.0/reference/operator/query/elemmatch/)
- [MongoDB 8.0 filtered positional updates](https://www.mongodb.com/docs/v8.0/reference/operator/update/positional-filtered/)
- [MongoDB 8.0 multikey index bounds](https://www.mongodb.com/docs/v8.0/core/indexes/index-types/index-multikey/multikey-index-bounds/)
- [monSQLize 4.0.1 public README](https://github.com/devcodex-labs/monSQLize/blob/4107c5347b093c1943d34af0b77aad70a5f3aece/README.md)
