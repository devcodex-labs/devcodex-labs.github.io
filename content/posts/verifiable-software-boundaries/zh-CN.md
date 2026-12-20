---
id: "verifiable-software-boundaries"
slug: "verifiable-software-boundaries"
lang: "zh-CN"
title: "从异步协作到运行时治理，如何建立可验证的边界"
summary: "通过三个工程案例，核实异步任务实际完成了什么、模型文档描述了什么，以及依赖升级保留了哪些行为。"
status: "published"
publishedAt: "2026-12-19"
updatedAt: null
author: "devcodex-labs"
category: "application-data"
tags: ["review", "authorization", "validation", "data"]
projects: ["codex-bridge", "vextjs", "monsqlize"]
series: "system-boundaries"
seriesOrder: 8
featured: false
translationOf: {"id":"verifiable-software-boundaries","lang":"en"}
---

进度卡上的步骤可以全部勾选，任务却仍在运行。模型文档可以在数据库尚未连接时展示表结构。驱动升级也可以顺利通过冒烟测试，而应用依赖的旧值能否精确保留，仍需单独验证。设计系统时，可以先问清每个信号究竟能证明什么，再为跨过下一道边界补上相应的检查。

## Codex Bridge 分别核实执行状态与会话汇报

Codex Bridge v1.2.5 将 Turn 的原生状态和执行者上报的步骤清单分开。清单说明进度，原生终态记录 Turn 已完成、失败还是中断。会话汇报也有独立的过程。取得发送许可（claim）只允许发起一次尝试，提交消息记录了这次尝试，匹配的回执（ACK）确认宿主已收到。原会话实际出现一条包含已核实结果的答复，才算验证了汇报。 [v1.2.5 发布记录](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.2.5) · [架构说明](https://github.com/devcodex-labs/codex-bridge/blob/v1.2.5/docs/architecture.md) · [发布工作流](https://github.com/devcodex-labs/codex-bridge/actions/runs/50456277078)

带编号通知的恢复也体现了这条边界。宿主先核实原会话中那条实际通知的来源。恢复出的关联只用于定位原执行范围，后续读取仍须遵守已有授权。符合条件的可见卡片已登记自动汇报、清单步骤均已完成且无待处理交互时，可以额外做至多三次间隔更短的只读检查，确认原生终态后再决定如何汇报，未确认时回到常规的 60 秒刷新节奏。送达结果不明时，应在原范围内只读核对那次尝试。含糊的回执不会增加执行或发送权限。 [编号恢复改动](https://github.com/devcodex-labs/codex-bridge/commit/3e873da9a675fc276b9af509f2751ba4704c8387) · [发布提交](https://github.com/devcodex-labs/codex-bridge/commit/8b9c72dd15c8a38f6f9b167a762f1d6668e5f09d)

## VextJS 从声明文本扩展模型文档

VextJS 在 `openapi.docs.code.models.parsers` 下加入了静态模型来源。内置解析器读取 Prisma 6 schema 的一部分语法，从选中的文件提取字段、关系和可识别的索引。自定义 `ModelDocsParser` 接收选定的源文本。Sequelize 6 参考解析器演示了有限范围内的 JavaScript `sequelize.define` 和 TypeScript `Model.init` 声明。省略 `parsers` 时，沿用已有的 monSQLize 模型文档行为。 [实现提交](https://github.com/devcodex-labs/vextjs/commit/a5c35e2983a3a5c4a4ae3a09813ffca1dcf5fa06) · [静态模型文档指南](https://github.com/devcodex-labs/vextjs/blob/a5c35e2983a3a5c4a4ae3a09813ffca1dcf5fa06/website/docs/en/guide/openapi.md#static-models-documentation)

有了这条边界，可以通过检查文件选择规则和解析输出，确认文档实际覆盖哪些声明。Prisma Client、数据库连接和应用的持久化行为各有自己的运行时验收。发布状态同样要单独核对。v2.2.1 的发布工作流通过了 CI 验证作业，最后一次只检查、不发布的预检失败，npm 发布步骤随即跳过。截至 12 月 19 日 14:44 UTC，npm 的版本接口和对应的 GitHub Release 接口均返回 404。 [v2.2.1 候选提交](https://github.com/devcodex-labs/vextjs/commit/ae9545e555b5e747d0dc9b57b9a01fec8c5d27b5) · [发布工作流](https://github.com/devcodex-labs/vextjs/actions/runs/50477008882)

## monSQLize 验证驱动升级要保留的数值与时间语义

monSQLize 4.0.1 的安全更新将 MongoDB Node.js 驱动固定为 7.9.1，并将包的最低 Node.js 版本提高到 20.19.0。托管适配器把受支持的 BSON 6 `Decimal128` 实例的原始编码复制到当前驱动类型中。集成测试逐字节比较嵌套的十进制值，直接验证兼容边界上的数据。若经 JavaScript `Number` 中转，这类值可能损失十进制精度。 [4.0.1 变更记录](https://github.com/devcodex-labs/monSQLize/blob/4107c5347b093c1943d34af0b77aad70a5f3aece/changelogs/v4.0.1.md) · [Decimal128 集成测试](https://github.com/devcodex-labs/monSQLize/blob/4107c5347b093c1943d34af0b77aad70a5f3aece/test/integration/mongodb/legacy-decimal128.test.ts)

同一发布周期的缓存锁测试用类似方法验证时间。测试固定 `Date`，把时钟推进到锁的截止时间之后，再检查清理是否移除过期锁。断言由过期规则和测试控制的时钟决定。包是否可用也可以直接核实。npm 发布作业成功，注册表已提供 4.0.1。Git 标签指向 npm 包对应的源代码提交，而独立的 GitHub Release 接口在 14:44 UTC 仍返回 404。 [时钟测试改动](https://github.com/devcodex-labs/monSQLize/commit/08723cbc70cdf195a981e27ecaf3059aeef0df53) · [npm 发布工作流](https://github.com/devcodex-labs/monSQLize/actions/runs/50472111772) · [注册表元数据](https://registry.npmjs.org/monsqlize/4.0.1)

设计评审时，可以为每次跨越边界写一条验收检查。从原 Turn 核实执行状态，从实际会话核实汇报。从源声明核对解析输出，再单独验证数据库行为。对应用依赖的字节与过期行为做断言，然后到使用者实际获取产物的渠道核实发布。
