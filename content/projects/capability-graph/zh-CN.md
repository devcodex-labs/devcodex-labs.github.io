用于声明、选择与解析应用能力的本地优先目录。

## 用途与设计边界

提供者声明稳定 ID、用法和依赖关系。调用方可直接从本地提供者文件解析已知 ID，无需模型。适用条件和声明依赖供宿主做后续决策。

## 上手与兼容性

正式包安装

```sh
npm install @devcodex/capability-graph@2.2.0
```

2.2.0 支持 Node.js `^20.19.0 || >=22.12.0`。把提供者声明保存为 `provider.json`，将下列 ESM 脚本保存为同目录的 `static.mjs`，运行 `node static.mjs`。声明包含 `acme::route` 及其依赖 `acme::schema`。 [v2.2.0 提供者声明](https://github.com/devcodex-labs/capability-graph/blob/f2e4e38f1c4758f959652f221e285a523eac0996/README.md#your-first-graph)

```js
import { CapabilityGraph } from '@devcodex/capability-graph';
import { fileURLToPath } from 'node:url';
const file = fileURLToPath(new URL('./provider.json', import.meta.url));
const graph = await CapabilityGraph.open({ providers: [{ file }] });
try {
  const result = await graph.resolve({ ids: ['acme::route'] });
  console.dir(result, { depth: null });
}
finally { await graph.close(); }
```

文档中的结果包含两个能力 ID、`meta.completeness: 'complete'` 和 `unresolved: []`。静态解析为宿主提供依赖信息，授权与执行由宿主决定。
