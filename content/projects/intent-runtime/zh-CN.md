将自然语言请求转化为应用可审查的结构化意图。

## 用途与设计边界

解析器提取目标、约束与缺失信息。遇到不明确的约束时，宿主可暂停流程，把解析结果留作后续决策的输入。模型执行器由调用方提供，结构化结果本身不会执行请求中的动作。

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
  const result = await intent.parse({ input: 'Find invoice 42. Do not send it.' });
  const { constraints: rootConstraints, intents } = result.effective;
  console.dir({ rootConstraints, intents, issues: result.issues }, { depth: null });
} finally { await intent.dispose(); }
```

核对查询目标，并检查根级与各意图节点上约束的 kind 和 scope。无论解析器将禁止发送记录在哪一层，宿主都须保留这项限制。具体措辞随模型变化。宿主在分派前核对歧义与业务规则，并单独判断授权。
