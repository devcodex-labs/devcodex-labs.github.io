---
id: "schema-input-boundary"
slug: "schema-input-boundary"
lang: "zh-CN"
title: "在输入边界使用 schema-dsl"
summary: "用字段校验处理单条记录，再由应用核对双语内容清单。"
status: "published"
publishedAt: "2026-12-05"
updatedAt: null
author: "devcodex-labs"
category: "application-data"
tags: ["validation","data"]
projects: ["schema-dsl"]
series: "system-boundaries"
seriesOrder: 4
featured: false
translationOf: {"id":"schema-input-boundary","lang":"en"}
---

## 在数据进入时校验

导入工具收到的记录可能来自不同编辑器。导入时应先定义所需字段，对每条记录完成校验，再决定路由。字段不符合规则时，可报告源文件名，保留上一份已经复审的产物。

## 使用显式规则

pure 入口无需全局字符串扩展。在 `schema-dsl@3.0.5` 中，以下规则要求标题为 3–80 个字符，语种为 `en` 或 `zh-CN`。末尾的 `!` 表示字段必填。

```js
import { s, validate } from 'schema-dsl/pure';
const page = s({ title: s('string:3-80!'), language: 'en|zh-CN!' });
const records = [
  { title: 'Project guide', language: 'en' },
  { title: 'Project guide' },
  { title: 'Project guide', language: 'fr' },
  { title: '', language: 'zh-CN' },
];
console.log(records.map(record => validate(page, record).valid));
// [true, false, false, false]
```

本机使用 3.0.5 实测四条记录的结果为 `[true, false, false, false]`。枚举写为可选的 `en|zh-CN` 时，缺少语种的记录会通过。

## 整套清单约束在上一层检查

两条分别通过校验的记录仍可能冲突。假设导入器统一把路由 slug 转为小写，`content/Guide.en.md` 和 `content/guide.en.md` 都会映射到 `/blog/guide/`，此时报告两个来源路径及冲突 URL。整份清单通过路由冲突、重复 ID 和翻译目标检查后，再替换上一份产物。

## 来源

- [固定版本公开文档 0c5d600e3c24](https://github.com/devcodex-labs/schema-dsl/blob/0c5d600e3c24814a714ec94a3ed7629835c6b0b7/README.md)
- [3.0.5 的枚举解析与必填后缀](https://github.com/devcodex-labs/schema-dsl/blob/0c5d600e3c24814a714ec94a3ed7629835c6b0b7/src/parser/DslParser.ts#L419-L451)
- [GitHub v3.0.5](https://github.com/devcodex-labs/schema-dsl/releases/tag/v3.0.5)
