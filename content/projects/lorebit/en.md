An early design preview for traceable, provider-neutral RAG knowledge workflows.

## Use cases and boundaries

The public design treats ingestion, retrieval, citations and document changes as stages with observable state. It describes a replaceable storage adapter boundary and a user-facing contract for checking evidence and handling stale material. These are design commitments documented in the public repository.

## Getting started and compatibility

Start with the Chinese design documents. The proposed workflow defines the scope, admits a source, retrieves supporting material and lets users inspect the citation and source version. When a source changes, review the affected evidence before reusing an answer. The SDK and database adapters are still in design. [Pinned 0.x behavior contract](https://github.com/devcodex-labs/lorebit/blob/825066417972bb58082fe3d6f44b85cf9238f359/docs/zh/reference/behavior-contract.md) · [Pinned acceptance scenarios](https://github.com/devcodex-labs/lorebit/blob/825066417972bb58082fe3d6f44b85cf9238f359/docs/zh/reference/acceptance-scenarios.md)
