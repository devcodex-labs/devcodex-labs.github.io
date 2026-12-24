用于 MongoDB 查询、模型与缓存的 Node.js 数据访问层。

## 上手与兼容性

正式包安装

```sh
npm install monsqlize@4.0.1
```

4.0.1 要求 Node.js 20.19+。从 3.6.0 升级前请查阅[驱动迁移说明](https://github.com/devcodex-labs/monSQLize/blob/main/MIGRATION.md)。已核实的运行时是 MongoDB。MySQL、PostgreSQL 属于路线图。可将示例保存为 `.mjs` 并连接已有的本地 MongoDB 测试库。命中时输出 `demo.reports` 中的匹配文档，找不到 `slug: 'weekly'` 时输出 `null`。

```js
import MonSQLize from 'monsqlize';
const store = new MonSQLize({ type: 'mongodb', databaseName: 'demo',
  config: { uri: 'mongodb://127.0.0.1:27017' } });
await store.connect();
try { console.log(await store.collection('reports').findOne({ slug: 'weekly' })); }
finally { await store.close(); }
```

## 用途与设计边界

Node.js 应用可通过 collection 或 model 入口组织数据访问。查询保留 MongoDB 语义。应用可用 `writePathPolicy` 将指定命名空间设为 `model-only`，阻止直接写入。经 Model 写入时应用对应的钩子和默认值。连接配置与关闭由宿主负责。 [v3.6.0 写入路径策略](https://github.com/devcodex-labs/monSQLize/blob/67b9fab03bd627034b10d9ab264962e0def8beae/README.md#write-path-policy)

## 公开贡献记录

Rocky 更新了 README 中 3.6.0 的版本说明入口，并发布 v3.6.0。 [GitHub 提交与作者记录](https://github.com/devcodex-labs/monSQLize/commit/67b9fab03bd627034b10d9ab264962e0def8beae)
