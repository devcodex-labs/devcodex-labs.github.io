---
id: "startup-and-route-readiness"
slug: "startup-and-route-readiness"
lang: "zh-CN"
title: "启动配置只解析一次，空路由扫描也发出就绪事件"
summary: "通过 VextJS 2.2.1 和 OpenTelemetry 的 VextJS 适配器，分别验证配置提供器的执行、路由就绪时机和诊断输出。"
status: "published"
publishedAt: "2026-12-22"
updatedAt: null
author: "devcodex-labs"
category: "application-data"
tags: ["routing", "validation", "observability"]
projects: ["vextjs", "opentelemetry"]
series: "system-boundaries"
seriesOrder: 11
featured: false
translationOf: {"id":"startup-and-route-readiness","lang":"en"}
---

配置提供器可能在启动时执行 I/O，路由扫描也可能成功完成且得到零条路由。对于依赖框架生命周期的插件，配置何时确定、路由何时就绪，都会影响插件的行为。

## 用同一次提供器执行结果决定启动模式

VextJS 的生产 CLI 现在由主进程执行一次启动配置提供器，校验所得配置，再选择单进程或 Cluster 模式。在 Cluster 模式下，工作进程复用主进程生成的配置补丁。必需的提供器报错或配置无效时，启动会在处理端口冲突前终止。验证时可以记录提供器的调用次数，并比较各工作进程收到的配置值。 [实现与回归测试](https://github.com/devcodex-labs/vextjs/commit/21b48b39ccc034401e40240c10263c109004421c)

## 空路由扫描也会完成加载阶段

路由目录为空或不存在时，只要扫描成功完成，框架仍会发出已有的 `routes:ready` 钩子。开发环境的重载沿用同一条加载路径。因此，删除最后一条文件路由后，监听钩子的插件仍有机会在替换后的适配器上注册自己的路由。源码中的测试覆盖了启动，以及开发时文件路由减至零条的过程。 [路由加载与重载测试](https://github.com/devcodex-labs/vextjs/commit/21b48b39ccc034401e40240c10263c109004421c)

OpenTelemetry 的 VextJS 适配器就使用了这个钩子。2.1.20 默认启用 `GET /_otel/status`。设置 `statusEndpoint: false` 后，初次注册和重载时通过钩子注册都会跳过，遥测采集仍可继续。在导出日志时，适配器会过滤部分顶层结构化字段，包括配置指定的脱敏字段名。序列化 `Error` 对象时，它会省略原始错误消息和堆栈，同时把原始参数交给应用日志器。适配器测试分别检查了端点注册、遥测初始化和两条日志输出路径。 [适配器改动与测试](https://github.com/devcodex-labs/opentelemetry/commit/2dd0dc39d7e9780138711c7b030c7c255687108c) · [npm 包](https://registry.npmjs.org/@devcodex/opentelemetry/2.1.20)

## 安装包与 CI 各自能证明什么

npm 记录的 VextJS 2.2.1 发布时间是 12 月 22 日 10:21 UTC。发布包包含本文讨论的启动、路由加载和开发重载变更。注册表元数据省略了 `gitHead`，公开 Git 标签和 GitHub Release 中均未查到 2.2.1。实现提交对应的公开 CI 在 Node.js 20 和 22 上通过了单元及集成测试作业，整次运行因网站生产依赖审计失败而未通过。 [npm 包](https://registry.npmjs.org/vextjs/2.2.1) · [公开 CI 运行](https://github.com/devcodex-labs/vextjs/actions/runs/51028673781)

对于同时使用这两个包的应用，可以直接验证三个场景。分别统计单进程和 Cluster 启动时提供器的调用次数。删除最后一条文件路由，确认已启用的状态端点在重载后恢复。关闭状态端点，确认它仍未注册，同时遥测数据继续到达已配置的导出器。
