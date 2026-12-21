---
id: "vextjs-220-release-contract"
slug: "vextjs-220-release-contract"
lang: "zh-CN"
title: "VextJS 2.2.0 向使用者承诺了什么"
summary: "VextJS 2.2.0 将按需启用的模型文档与依赖升级纳入同一发行版。已发布的安装包和两个插件更新展示了如何验证这份兼容性契约。"
status: "published"
publishedAt: "2026-12-21"
updatedAt: null
author: "devcodex-labs"
category: "application-data"
tags: ["review", "validation", "data", "observability"]
projects: ["vextjs", "monsqlize", "opentelemetry", "nacos"]
series: "system-boundaries"
seriesOrder: 10
featured: false
translationOf: {"id":"vextjs-220-release-contract","lang":"en"}
---

现有 VextJS 应用可以先升级到 2.2.0，沿用原来的 Models 页面，再单独加入 Prisma 声明。两项操作各有兼容性要求。升级会更换依赖，增加文档来源会改变 Docs 界面读取和展示的文件。2.2.0 把这两项变化纳入同一个发行版，也为已有应用说明了各自的影响。

## 源码、文档与分发渠道使用同一版本

发布准备提交将尚未发布的 2.2.1 候选改动归入 2.2.0，并同步了 `package.json`、根目录锁文件、文档版本频道、能力清单、CLI 示例、变更日志和迁移说明。从 2.1.0 升级时，使用者可以直接对照 2.2.0 的公开记录，其中同时包含 Models Docs 扩展和依赖变更。 [准备提交](https://github.com/devcodex-labs/vextjs/commit/3d6b88ea742744e9d92a416e78aac348161a7616) · [2.2.0 变更日志](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/changelogs/v2.2.0.md)

附注标签 `v2.2.0` 指向该提交。GitHub Release 的发布时间为 12 月 21 日 01:55 UTC，npm 记录的发布时间为 02:00 UTC，`latest` 分发标签指向 2.2.0。发布工作流检查了各处版本是否一致，并让 Ubuntu、Windows 上的 Node.js 20 和 22 消费端作业使用同一个候选安装包。四项作业均通过，发布作业通过最终预检后使用了这份已验收的安装包。下载包的 SHA-512 与 npm 注册表的完整性字段一致，注册表的来源证明也记录了相同的摘要、标签提交和 GitHub Actions 运行。使用者由此可以核对该版本所对应的具体安装包。 [GitHub Release](https://github.com/devcodex-labs/vextjs/releases/tag/v2.2.0) · [发布运行](https://github.com/devcodex-labs/vextjs/actions/runs/50707657822) · [npm 元数据](https://registry.npmjs.org/vextjs) · [npm 来源证明](https://registry.npmjs.org/-/npm/v1/attestations/vextjs@2.2.0)

## 分别验证文档和运行时行为

启用 Docs 后，省略 `openapi.docs.code.models.parsers` 会沿用默认的 monSQLize 扫描和旧模型链接。混合项目可以显式列出 `monsqlize` 和 Prisma 文档来源。内置解析器从所选文件中读取受支持的 Prisma 6 语法，只凭声明就可以生成模型文档。应用可以通过 `ModelDocsParser` 接入其他来源，解析器收到选中的源文本。Sequelize 6 参考实现演示了有限范围内的 JavaScript `sequelize.define` 和 TypeScript `Model.init` 声明。文档契约覆盖解析器可以推导出的元数据。运行时契约仍由应用的数据库层及其 `app.db` 集成承担。 [Models Docs 指南](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/website/docs/en/guide/openapi.md#static-models-documentation) · [Sequelize 解析器示例](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/test/fixtures/docs-models/sequelize-parser.ts)

VextJS 还固定了 `monsqlize@4.0.1`（使用 MongoDB 驱动 `7.9.1`）和 `sharp@0.35.6`，Node.js 支持范围仍为 `^20.19.0 || >=22.12.0`。直接导入 monSQLize 的应用应与 VextJS 对齐依赖版本，以便共享 Model 注册表。使用 `timeoutMS` 或 `timeoutMode` 的应用需要核查驱动行为变化。Vext 的 `database.maxTimeMS` 控制服务端查询执行时间，有自己的语义。混合项目在升级时可以先检查一个旧的 Docs 链接和一个新增的 Prisma 条目，再单独验证应用的模型查找和查询超时行为。 [迁移说明](https://github.com/devcodex-labs/vextjs/blob/v2.2.0/MIGRATION.md#upgrading-to-220)

## 插件把兼容性落实到具体场景

当天在 npm 发布的两个插件补丁提供了下游验证案例。`@devcodex/opentelemetry@2.1.19` 在遥测中保留带类型的 VextJS HTTP 错误状态，在发出 `routes:ready` 的路由重载后恢复状态端点，并在 JSONL 输出中保留父 span ID。`@devcodex/nacos@0.2.12` 在插件初始化时挂载远程配置对象，即使首次拉取为空或失败，订阅也能在启动后写入第一个有效值。它还把 public 命名空间映射到 Config API 的空租户，供长轮询使用。这些都是应用可观察的行为，需要在框架版本之外单独验证。例如，将一次错误响应与产生的遥测记录对照，再测试启动后才到达的配置更新。 [OpenTelemetry 改动](https://github.com/devcodex-labs/opentelemetry/commit/ac6fca432bb80eb42e52d89c994fd9d671a10339) · [OpenTelemetry npm 包](https://registry.npmjs.org/@devcodex/opentelemetry/2.1.19) · [Nacos 改动](https://github.com/devcodex-labs/nacos/commit/60f87a09deb595532f9aae8ad1a8a93f6dbd1d6d) · [Nacos npm 包](https://registry.npmjs.org/@devcodex/nacos/0.2.12)
