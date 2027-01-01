在 Node.js 中查询行政区划，用本地 SQLite 保留已获取的记录。

## 上手与兼容性

使用 Node.js 24.15.0 或更高的 24.x 版本，从公共 npm 安装。

```sh
npm install @devcodex/world-regions@1.0.4
```

包支持 ESM 和 CommonJS。以下离线示例读取随包提供的国家和地区快照，完成后关闭本地 SQLite 实例。

```js
import { createRegions } from '@devcodex/world-regions'
const regions = createRegions({ offline: true })
try {
  const { items } = await regions.listCountries({ language: 'zh-CN' })
  console.log(items.find(item => item.countryCode === 'CA'))
} finally {
  await regions.close()
}
```

## 用途与设计边界

可用区划 ID 查看下级区域、搜索名称，并按指定范围核对所选节点。库实例复用 SQLite 中已有的记录。在线查询尚未存储的范围需要访问外部数据，覆盖程度取决于可获得的来源证据。保存业务选项前可检查返回的覆盖范围与选择校验状态。[固定版本中文使用指南](https://github.com/devcodex-labs/world-regions/blob/613a97534995710c91d8fda56ca4966f485cfcdd/README.md)
