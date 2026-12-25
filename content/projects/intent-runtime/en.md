Turn a request into goals, constraints, changes and structured fields that a Node.js app or MCP server can inspect.

## Getting started and compatibility

Install the released package

```sh
npm install @devcodex/intent-runtime@3.0.0 schema-dsl@3.0.4
```

Use Node.js 20+ and ESM. Version 3.0.0 requires the exact `schema-dsl@3.0.4` peer. If the same installation already uses Schema DSL 3.0.5, use a separate project for this example. Run the fragment with a model executor configured by the host. [v3.0.0 model executor setup](https://github.com/devcodex-labs/intent-runtime/blob/46e28b22d4b6c484abb0e4e20f1994e4186d90cf/README.md#connect-a-model-or-gateway)

```js
import { Intent } from '@devcodex/intent-runtime';
// executor is the model executor configured by the host.
const intent = new Intent({ language: 'en', executor });
try {
  const result = await intent.parse({ input: 'Check order 000123. Do not cancel it.' });
  const { constraints: rootConstraints, intents } = result.effective;
  console.dir({ rootConstraints, intents, issues: result.issues }, { depth: null });
} finally { await intent.dispose(); }
```

Check for both the lookup goal and the instruction to leave the order intact. A constraint can appear at the root or on an individual intent. The application should check both places and handle authorization separately.
