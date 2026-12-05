---
id: "capability-dependencies"
slug: "capability-dependencies"
lang: "zh-CN"
title: "让能力依赖显式可复核"
summary: "先解析显式能力 ID 和依赖，再由宿主决定执行。"
status: "published"
publishedAt: "2026-12-05"
updatedAt: null
author: "devcodex-labs"
category: "agent-infrastructure"
tags: ["routing","validation"]
projects: ["capability-graph"]
series: "system-boundaries"
seriesOrder: 5
featured: false
translationOf: {"id":"capability-dependencies","lang":"en"}
---

## 给能力分配稳定身份

不同提供者可能使用同一个工具简称。用 `providerId::capabilityId` 指定一个已声明的能力，在加载配置中固定提供者版本及对应的定义。

## 解析本地声明

使用 Node.js 20.19+（20.x）或 22.12+ 安装 `@devcodex/capability-graph@2.2.0`。把声明保存为 `provider.json`，把同目录下的 ES 模块保存为 `resolve.mjs`，运行 `node resolve.mjs`。已知 ID 可直接选中报表查看能力，无需调用模型。

```json
{"providerId":"reports","name":"Reports","version":"1.0.0","capabilities":[{"id":"schema","name":"Report schema","description":"Fields in a report"},{"id":"view","name":"View report","description":"Open a report","relations":{"requires":["schema"]}}]}
```

```js
import { CapabilityGraph } from '@devcodex/capability-graph';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('./provider.json', import.meta.url));
const graph = await CapabilityGraph.open({ providers: [{ file }] });
try {
  const result = await graph.resolve({ ids: ['reports::view'] });
  console.log({
    completeness: result.meta.completeness,
    nodes: result.nodes.map(({ capability, origin, applicability }) => ({
      id: capability.id, origin, applicability: applicability.status,
    })),
    edges: result.edges,
    unresolved: result.unresolved,
  });
} finally {
  await graph.close();
}
```

## 执行前审查解析结果

本机使用 2.2.0 实测返回 `complete`，其中 `reports::view` 标为 `selected`，`reports::schema` 标为 `dependency`。`requires` 边从 `reports::view` 指向 `reports::schema`，`unresolved` 为空。

把 view 的 `requires` 数组改成 `["shared::schema"]`，仍只加载 reports 提供者。本机实测返回 `partial`，保留已选中的 view，并在 `unresolved` 列出指向 `shared::schema` 的边，原因是 `target_unavailable`。先等依赖提供者可用并完成解析，再分派执行。

声明含适用条件时，通过 `context` 传入已核实的业务事实。如果必要节点的适用性为 `unknown`，先补齐事实。宿主负责检查权限，并依据依赖边安排顺序。返回的节点列表按 ID 排序。

## 来源

- [固定版本公开文档 f2e4e38f1c47](https://github.com/devcodex-labs/capability-graph/blob/f2e4e38f1c4758f959652f221e285a523eac0996/README.md)
- [2.2.0 的解析状态和未解析依赖诊断](https://github.com/devcodex-labs/capability-graph/blob/f2e4e38f1c4758f959652f221e285a523eac0996/src/resolver.ts#L13-L47)
- [GitHub v2.2.0](https://github.com/devcodex-labs/capability-graph/releases/tag/v2.2.0)
