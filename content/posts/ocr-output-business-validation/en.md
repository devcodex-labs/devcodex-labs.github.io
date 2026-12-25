---
id: "ocr-output-business-validation"
slug: "ocr-output-business-validation"
lang: "en"
title: "OCR returned JSON. When is it ready to import?"
summary: "Use Extraction Runtime 1.0.2’s item results to design retryable parsing, business validation, and import decisions."
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "ai-engineering"
tags: ["data","validation"]
projects: ["extraction-runtime"]
featured: false
---

One expense document in an OCR batch returns a JSON object with the supplier's name and no amount due. Another includes an amount, but its unit disagrees with the document. Marking both as successful model calls makes the import dashboard look healthy and leaves accounting to investigate the discrepancies. A production extraction flow asks three distinct questions: did the runtime obtain a readable object, does the application accept the fields, and did the accepted result make it into the business store? Keep an observable answer for each.

The example is the public `@devcodex/extraction-runtime@1.0.2`. Its `extractStructured` entry point accepts document and image URLs for a fixed Mistral OCR model identifier. It sends a JSON Schema to the provider to request a structured annotation. A provider schema guides output shape. The application still owns what “amount due” means, how it differs from a pre-tax subtotal, and how rounding or currency affects a reconciliation rule. Asking the model to “read carefully” makes a poor substitute for testable acceptance rules.

## Keep a failure at the level where it happened

Version 1.0.2 checks call-level configuration first, then preserves each item's input index and valid caller-supplied ID. A configuration error rejects the call before provider attempts. A malformed item, timeout, or annotation parse failure produces an error in that item's position. Items are processed serially within the call, and independent calls can overlap. The runtime requires the annotation to be a JSON string that parses to an object, with separate outcomes for missing output, malformed JSON, and invalid shape. It leaves fenced text and arrays outside that successful path. A TypeScript generic describes the data expected by a caller. Runtime validation has to inspect the actual value.

**Figure 1 · What each stage can establish.** Conceptual flow. Item failures retain their position. A readable object still passes through business rules before anything is imported.

~~~mermaid
flowchart TD
  accTitle: Document extraction and import decisions
  accDescr: Bad call configuration rejects the batch. Item errors retain their position. A JSON object goes to business validation before import.
  A["Call config"] --> B{"Valid?"}
  B -->|"No"| Z["Reject call"]
  B -->|"Yes"| C["Process item"]
  C --> D{"Object?"}
  D -->|"No"| X["Item error"]
  D -->|"Yes"| E["Business rules"]
  E -->|"Pass"| F["Import"]
  E -->|"Fail"| G["Review"]
  X ~~~ G
  Z ~~~ X
~~~

This interface lets the application direct errors to the right people or policies. An authentication failure commonly means fixing the integration. Retrying every file with the same configuration will not help. A temporary network error can qualify for an item retry within the application's budget. An unsupported file may need conversion or a different ingest path. An object with missing business fields should be reviewable as extracted but unaccepted, without confusing the availability rate of the provider. Logs can carry an internal job identifier, the stage, an error code, and an appropriate provider request ID. URLs, raw responses, and prompts can contain business data and belong in a restricted location, if retained at all. The checks for this article use offline fixtures and sent no document to a provider.

## Bind edits and retries to a document version

In a synthetic expenses workflow, assume the application owns a currency directory and a rule for the smallest currency unit. Validate field types and supported currency codes deterministically before reconciling totals and line items. Representing amounts as integer minor units is one option. The application's model still has to define rounding when parsing the source amount. For missing fields, link the reviewer to the relevant field or page when the origin is available, and flag unknown positions for review. A convincing object whose total balances can still contain two offsetting recognition errors. A total check alone cannot replace field-level validation.

Extraction candidates and ledger entries need distinct identities. A candidate key can combine document ID, document revision, and extraction policy version so different models can be compared. The ledger should enforce a unique business identity such as the expense claim or purchase order. A model upgrade or replacement upload does not authorize another booking. For an already imported record, use an explicit correction linked to the earlier entry. Before import, bind human approval to the document and candidate revision so it cannot silently transfer to new inputs. A replacement supplier document should keep its predecessor's outcome inspectable. A new model or prompt can run alongside the old one on a known corpus before becoming the default. If part of a batch fails, resubmit only the eligible files and join results by the application's stable ID. The input index supplied by the runtime is local to the call and can change when retrying a subset. Serial processing inside each call also leaves global concurrency up to the application. Use a queue or concurrency budget when several users submit batches.

**Figure 2 · Application states for one document.** Teaching state diagram. A parsed object can need review or become eligible. It reaches imported only after storage confirms the write.

~~~mermaid
stateDiagram-v2
  accTitle: Application states of an extracted document
  accDescr: Validation may send the parsed object to review. A validated original or approved correction is ready to import. Only confirmation from storage marks it imported.
  state "Parsed" as Parsed
  state "Review" as Review
  state "Ready" as Ready
  state "Imported" as Stored
  [*] --> Parsed
  Parsed --> Review: Rule fails
  Parsed --> Ready: Passes
  Review --> Ready: Edit passes
  Ready --> Stored: Write confirmed
~~~

When an import times out, query its outcome under the business identity. If it remains uncertain, leave it ready with the last known error and reconcile. Retrying under a fresh extraction-version key would sidestep the identity meant to prevent duplicate booking. A batch dashboard should represent a mix of imported, needs review, and technical failures. One rejected item should not require replaying confirmed imports.

### Measure the fields that create review work

Start with a small labeled corpus that you are authorized to use. Define document type, page count, and scan quality before collecting results. Count missing amounts, wrong amounts, and amounts without reliable source locations separately. For example, count a missing total among documents with a known total, and count a wrong amount among results that actually returned an amount. Dividing both by the number of batches hides the difference between omissions and misreads. Use the same corpus and validation rules for an upgrade, then compare field-level changes and review load. Define acceptance criteria before looking at candidate outputs, especially for fields that can cause an incorrect payment.

Make review state explicit. A readable object rejected by business rules can be corrected; an unreadable file may require a replacement upload; an already imported result needs a traceable revision. When a rerun yields a fresh object, keep the provenance and generation of prior human decisions, instead of silently overwriting reviewed fields. Review workload then becomes an observable business outcome rather than a proxy for provider availability.

## Test an object a permissive importer would wrongly accept

The pinned repository tests deliberately ask for a field and return an object that lacks it. The runtime still reports successful object parsing. Another test puts a network error in the middle of a batch and checks that the third item completes and retains its identity. On December 25, 2026, all 44 tests from that source revision passed under Node.js 24.22.2. They cover controlled doubles and local HTTP paths. There was no live Mistral recognition run. Estimating recognition accuracy requires a fixed public or authorized corpus and field-level rates for omissions, errors, and manual repairs.

The follow-up used the pinned source's internal adapter test entry point and four synthetic responses. It sent no document. Each outcome gives the observed parse result, then the teaching validator’s decision. The validator accepts CNY, requires integer minor units, and reconciles line amounts. A total of 12,500 means 125 yuan. D2 returned `STRUCTURED_OUTPUT_INVALID_JSON`.

| Input | Observed outcome |
| --- | --- |
| D1, total 12,500 with lines 11,000 and 1,500 | Parsed. Eligible to import. |
| D2, truncated JSON | Invalid JSON. No object to validate. |
| D3, currency and two lines but no total | Parsed. Review missing total. |
| D4, total 12,500 with lines 11,000 and −1,500 | Parsed. Review the sum of 9,500. |

D1 satisfies the teaching rules. Two incorrect lines can still cancel each other out, so independently compare sampled fields with the source document. For D3 and D4, record the failing field and candidate identity. After a human correction, repeat the submission under the same booking identity and assert a single ledger result. That persistence test belongs in the integrating application. The four-response fixture exercised extraction and rule checking.

- [Extraction Runtime 1.0.2 API and scope](https://github.com/devcodex-labs/extraction-runtime/blob/7a182483282fcf2df36cd0f78b778fdcd9e1e58f/README.md)
- [Item processing and parsing implementation](https://github.com/devcodex-labs/extraction-runtime/blob/7a182483282fcf2df36cd0f78b778fdcd9e1e58f/src/structured/runtime.ts)
- [Extraction tests from the pinned revision](https://github.com/devcodex-labs/extraction-runtime/blob/7a182483282fcf2df36cd0f78b778fdcd9e1e58f/test/structured-runtime.test.mjs)
- [Mistral document processing guide](https://docs.mistral.ai/studio/document-processing/process-documents)
