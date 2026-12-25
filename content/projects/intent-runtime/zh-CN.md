把自然语言请求整理成目标、限制、变更和结构化字段，供 Node.js 应用或 MCP 服务检查。

## 上手与兼容性

正式包安装

```sh
npm install @devcodex/intent-runtime@3.0.0 schema-dsl@3.0.4
```

要求 Node.js 20+ 和 ESM。3.0.0 的 peer 依赖精确要求 `schema-dsl@3.0.4`。如果当前项目已使用 Schema DSL 3.0.5，请在单独的项目中运行示例。下列片段需要宿主配置模型执行器。 [v3.0.0 模型执行器配置](https://github.com/devcodex-labs/intent-runtime/blob/46e28b22d4b6c484abb0e4e20f1994e4186d90cf/README.md#connect-a-model-or-gateway)

```js
import { Intent } from '@devcodex/intent-runtime';
// executor 由宿主配置。
const intent = new Intent({ language: 'en', executor });
try {
  const result = await intent.parse({ input: 'Check order 000123. Do not cancel it.' });
  const { constraints: rootConstraints, intents } = result.effective;
  console.dir({ rootConstraints, intents, issues: result.issues }, { depth: null });
} finally { await intent.dispose(); }
```

请检查查询目标和禁止取消的约束。限制可能出现在根级或单条意图上。应用需要在调用工具前检查这两个位置，并独立判断操作权限。
