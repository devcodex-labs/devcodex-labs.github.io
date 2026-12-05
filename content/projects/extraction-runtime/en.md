An ESM runtime for structured document extraction and local parser extensibility.

## Use cases and boundaries

Use the model catalog to discover supported input families and choose a provider adapter before making an extraction call. Structured extraction accepts a schema and distinguishes input-level results from call-level rejection. Local extraction has its own parser path, so an application can set separate rules for local files and provider requests.

## Getting started and compatibility

Install the released package

```sh
npm install @devcodex/extraction-runtime@1.0.2
```

Node.js 20+, ESM only. The example is an offline catalog lookup. Provider access and data residency are separate concerns, and an adapter-supported model does not imply it is available to your account.

```js
import { listExtractionModels } from '@devcodex/extraction-runtime';
for (const entry of listExtractionModels()) {
  console.log(entry.provider, entry.model, entry.inputKinds);
}
```
