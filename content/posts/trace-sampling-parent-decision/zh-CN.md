---
id: "trace-sampling-parent-decision"
slug: "trace-sampling-parent-decision"
lang: "zh-CN"
title: "把下游采样率调到 100%，为什么链路还是缺了一段？"
summary: "从 @devcodex/opentelemetry 2.2.0 的父级采样决策出发，设计传播、根采样和尾采样的验收闭环。"
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "agent-infrastructure"
tags: ["observability","validation"]
projects: ["opentelemetry"]
featured: false
translationOf: {"id":"trace-sampling-parent-decision","lang":"en"}
---

一个订单网关把流量转到工作服务。排查一条罕见错误时，工作服务已经把采样率设为 100%，后端仍找不到这次请求的 Span。换个角度看，工作服务可能确实收到请求，也正确继承了上游标记为不采样的父级。于是局部的配置完全照常生效，排查者却把它理解成“这个服务一定会上报每个请求”。这里以虚构的服务链说明一个常见观测误差，真实证据来自公开的采样配置和可控的 SDK 决策测试。

分布式追踪由同一个 Trace 内的 Span 串起，一个 Span 表示一段操作。服务入口一旦能从传播上下文取得有效父级，当前操作就归属某条已有链路。父级采样器（ParentBasedSampler）再根据父级是本地还是远端、是否带 sampled 标记，选相应的采样分支。比例采样器放在 root 位置时，只为没有父级的新 Trace 计算选择。它使整条链路更可能坚持同一个决定，服务之间不会各掷一次骰子再拼出大量残片。前提是各处正确传播上下文并采用兼容策略。

## 先知道这个请求走 root 还是 parent

`@devcodex/opentelemetry@2.2.0` 的公开源码在由插件指定采样策略时构造 `ParentBasedSampler`，并将 `TraceIdRatioBasedSampler(ratio)` 放到 root 分支。配置解析也允许把采样器选择交回 OpenTelemetry SDK，具体要看显式比例及环境设置。部署中的诊断应收集生效配置和获取到的上下文；单靠后台的一个“采样率”数值，无法确定远端父级的决定，也无法证明导出方向畅通。本文只分析插件选定父级采样器时的通常分支。

**图 1 · 在 Span 开始时决定。** 概念图。根比例只在没有有效父级时起作用。

~~~mermaid
flowchart TD
  accTitle: 父级采样器的决定路径
  accDescr: 有父级时用其采样标记选择默认分支；没有有效父级时才使用根比例。
  A["开始 Span"] --> B{"有父级？"}
  B -->|"无"| C["根比例"]
  B -->|"有"| D{"已采样？"}
  D -->|"是"| E["保留"]
  D -->|"否"| F["丢弃"]
  C ~~~ E
~~~

这也解释了另一个相反的观察。把下游 root 比例设为零，已经标记采样的上游父级仍可让下游记录。在本文的受控实验里，SDK 分支使用合法、固定的 Trace ID 与两份只有 sampled 标记不同的远端父级上下文。分别以 0 和 1 作为 root 比例时，有效的 sampled 父级都得到记录并采样，未标记的父级都得到不记录。去掉父级后，两种比例才给出不同结果。测试使用 Node.js 24.22.2 与 `@opentelemetry/sdk-trace-base@2.12.2`，在 2026 年 12 月 25 日直接调用采样器，覆盖决定矩阵。应用自动注入、真实跨服务传输、批处理导出、Collector 和存储都没有参与这项测试。

| 传入的父级上下文 | 根比例 0 | 根比例 1 |
| --- | --- | --- |
| 无有效父级 | 不记录 | 记录且采样 |
| 远端父级已采样 | 记录且采样 | 记录且采样 |
| 远端父级未采样 | 不记录 | 不记录 |

复审另外用同版 SDK 手动创建两个 `reserve` Span，父级只有采样位不同。两个子 Span 的 Trace ID 都与远端父级相同。已采样的那条进入内存 exporter，记录的父 Span ID 与传入一致，子 Span 有自己的 ID。未采样的那条具备可继续传播的 Span 上下文，但 `isRecording()` 为假，内存 exporter 没收到它。因此，从 trace header 能读到 ID 不足以回推 Span 出现在后端。

SDK 规范还有「记录、未采样」这一种决定。本轮用自定义 `RECORD` 采样器另外创建一条，`isRecording()` 为真，采样位未设，`SimpleSpanProcessor` 的内存 exporter 依然是零条。父级采样矩阵里的默认分支与这个自定义对照应区分开。即使记录且采样，`forceFlush` 成功的内存实验也只能证明送达本地 exporter，不能代表生产 Collector 和后端已收到。

## 想保留少见错误，要在错误发生后仍拿得到 Span

头部采样在操作开始时决定，服务端只有当时可用的上下文与属性。它的优势是尽早减少生成和发送的追踪数据，代价是结束时才出现的异常或长延迟无法改变已经丢弃的决定。尾采样把决定推迟到 Collector 收到部分或充分的 Span 之后，可以按异常、耗时或属性组合挑出有价值的 Trace。要使用尾采样，首先让相关 Span 能到达 Collector；已经在进程内丢弃的 Span 无法在那里补出来。其次要保证同一 Trace 的 Span 能汇聚到负责其决定的实例，同时面对等待窗口、到达乱序、容量、故障重启及迟到 Span。用于保留错误的策略若收集过早就做决定，仍可能错过那条后到的错误 Span。

**图 2 · 从记录到后端要经过哪些判断。** 概念流程图。进程内采样和导出的状态各自可观测，最后才是 Collector 的保留决定。

~~~mermaid
flowchart TD
  accTitle: 从 SDK 采样到 Collector 选择
  accDescr: 先确认 Span 已记录并采样，再查导出与接收。如果 Collector 收到，同一 Trace 的 Span 汇聚后才应用尾采样。
  A["Span 结束"] --> B{"记录并采样？"}
  B -->|"否"| C["查采样决定"]
  B -->|"是"| D["查导出与接收"]
  D -->|"已送达"| E["按 Trace 汇聚"]
  D -->|"未送达"| F["查导出链路"]
  E --> G["Collector 尾采样"]
  C ~~~ D
~~~

工程中先从追踪缺段的反例收集证据。用已采样的远端父级发送一条请求，检查入口与下游的 Trace ID 和父 Span 关联；再用未采样父级送相同请求，确认业务仍执行，而追踪按策略缺失。如果实际链路都产生新 Trace，让传播问题单独失败；如果 Span 在本机读得到但 Collector 未收到，则检查导出、队列与接收器。采样不能替代全量请求指标，错误率和延迟预算仍应用适当的度量记录；只有对指标另设采集规则时才跟随自己的抽样策略。延迟和失败案例需要追踪细节时，再在可承受的数据量与保留策略下对尾采样做端到端测定。

### 设计一条能区分三种“没有”的探针

将探针分成三次独立观察。入口首先从请求上下文查看是否提取到了合法父级，并记录是否有 sampled 标记和可关联的 Trace ID。第二步在测试环境用进程内收集器或受控导出器核对已结束的 Span，这一步把“采样拒绝”同“记录了却没出进程”区分开。第三步再在 Collector 和后端用同一 Trace ID 查询，确认是否因队列、尾采样策略或后端摄入失败而不可见。每步都应保留自己的判定和时间窗，因为批处理导出会推迟可见时间。不能用后端短时间查不到 Trace 就为前两步补出结论。

探针最好有顺序对照：同样的本地工作由一个已采样远端父级触发，再由一个未采样父级触发，最后在没有父级时触发。后端对三个请求的处理状态应一致，追踪则按策略分流。遇到测试请求总是新起根时，先验证发送与接收是否采用同一种传播方案，并核对客户端是否仅构造了一个标识但没有把上下文交给实际出站调用。对于公开入口，还应明确接受外部采样标记的规则，避免对成本毫无约束的外部流量改变预期。测试用自造的 Trace ID 与无敏感业务内容的请求，不需要输出生产请求头。

如果团队要用尾采样保留超慢查询，先构造一条结束次序不直观的链路：入口 Span 先结束，后台 Span 延迟到达，并在最后出现失败。逐步延长收集窗口来判断观察结果在哪个点变化，再量化提高等待时间的内存代价和策略延迟。目标是验证完整性与预算能否同时成立，而非把 Collector 的成功响应当成整条 Trace 可靠到达的证明。

在评审“把一个服务设成全量采样”前，先写下真实目标：保留它产生的所有新根、遵循入口针对整条链路的选择，还是在流转后保留所有能识别的错误？这三项分别对应根设置、传播策略和末端观察方案，选错层级比比例选错更难靠仪表盘察觉。

- [OpenTelemetry SDK 规范的 ParentBased 采样器](https://opentelemetry.io/docs/specs/otel/trace/sdk/#parentbased)
- [OpenTelemetry 头采样与尾采样](https://opentelemetry.io/docs/concepts/sampling/)
- [插件 2.2.0 对 SDK 采样器的配置](https://github.com/devcodex-labs/opentelemetry/blob/733b2c32bb30d9853aff71c7d1995c00e9be901b/src/core/sdk-start.ts)
- [插件配置与环境解析](https://github.com/devcodex-labs/opentelemetry/blob/733b2c32bb30d9853aff71c7d1995c00e9be901b/src/core/config.ts)
