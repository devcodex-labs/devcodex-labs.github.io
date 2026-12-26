---
id: "typegen-diagnostic-contract"
slug: "typegen-diagnostic-contract"
lang: "zh-CN"
title: "静态分析不完整，CLI 为什么要保留不同原因？"
summary: "用 VextJS Typegen 的三个源码夹具，说明怎样减轻终端警告噪音，同时保留自动化依赖的诊断和完整性判断。"
status: "published"
publishedAt: "2026-12-26"
author: "devcodex-labs"
category: "application-data"
tags: ["validation", "observability"]
projects: ["vextjs"]
featured: false
translationOf: {"id":"typegen-diagnostic-contract","lang":"en"}
---

编辑一个插件时，终端里可能同时出现两句「静态分析不完整」。第一句指向一个从外部模块导入的工厂函数，分析器看得出调用形式，却无法从当前源码得知工厂返回什么。第二句指向应用自己的动态服务查询，服务名要到运行时才知道。两者都意味着工具缺少证据，却需要开发者采取不同动作。如果终端一直把它们报成同一种警告，重复的消息会挤掉需要处理的那条。如果直接从结果中删除第一句，依赖原结果的自动化又会少看到一项缺口。

VextJS 在 2026 年 12 月 25 日的公开提交 `a9df63d` 处理了这个问题。Typegen 从源码生成 TypeScript 声明，也能输出项目服务清单。它所做的静态投影，是把能从有限源码证明的声明映射成这些输出。例如，能识别的扩展名称可以进入工具视图，无法确定的动态查询则留下缺口。该提交在终端按原因呈现不完整信息，同时保留机器结果的字段和警告顺序。下文只讨论这个源码快照。其版本字段仍为 2.2.2，已发布的 `v2.2.2` 标签指向另一个较早提交。

## 同样是未知，下一步检查的对象不同

公开回归测试造了三个文件。下面是夹具的三个核心片段，分别放在对应文件中。两个包名仅用于观察源码语法，测试无需安装它们，也不会执行其中的工厂。

~~~typescript
// A · src/services/dynamic.ts
export default class Dynamic {
  run(key) { return this.app.services[key]; }
}

// B · src/plugins/factory.ts
import make from "unknown-package";
export default make();

// C · src/plugins/mixed.ts
import { make } from "@scope/plugin/factory";
export const appExtensions = {};
export default make();
~~~

第一个文件的服务键不是字面量，索引不能静态确定依赖哪一个服务。第二个文件有一个值导入，默认导出直接调用该导入绑定，且导入字符串长得像包名。这些语法事实足以记录 `package-factory` 原因。第三个文件也满足这类工厂形状，但旁边的 `appExtensions = {}` 不是索引器支持的扩展声明形式。这个文件同时具有两种原因。若每个文件只能保留一个标签，识别出包工厂时就可能覆盖真正需要检查的声明。

裸模块说明符（bare specifier）是 `unknown-package` 这种写在 import 中的模块标识。工具识别了字符串和绑定的形状，并未走实际解析流程。项目使用的加载器、工作区、包导出条件、安装状态与声明文件会影响后续结果。即使模块确实存在，工厂的返回值和运行时扩展也还未检查。开发者可以先确认依赖和导出入口，再用项目的类型检查与受控运行时验证分别回答两个问题。若自己的工具需要离线工作，这些验证也不该成为静态扫描的隐含前置条件。

**图 1 · 静态事实如何进入两种输出。** 概念分层图。原因与警告位置来自同一次生成。终端可以改变展示，JSON 保留结果。

~~~mermaid
flowchart TD
  accTitle: 从源码证据到终端和 JSON
  accDescr: 源码索引记录每个文件的原因。生成器产生有序警告及其索引。终端用原因决定显示级别，JSON 原样保留结果。
  A["静态源码索引"] --> B["每个文件的原因"]
  B --> C["有序警告"]
  C --> D["终端按原因显示"]
  C --> E["JSON 保留原结果"]
~~~

## 只改展示，混合原因仍留在警告里

实现把原因集合和 `warningIndex` 一起交给终端格式化器。生成器在追加这条警告前记录数组位置，所以位置对应当前这次生成。人读模式以「原因集合只有 `package-factory`」作为降到信息级的条件。包含该原因而又有其他原因的文件继续显示警告，同时仍参与包工厂信息汇总。机器模式则直接序列化 Typegen 结果。原因集合是内部展示输入，未借这次改动塞进公共 JSON，也没有为了展示再扫一遍源码。这一组织方式依赖警告与说明在同一代按相同顺序交付。

| 夹具 | 终端显示 | JSON 顺序 |
| --- | --- | --- |
| A | 警告 | 第 1 条 |
| B | 包工厂信息 | 第 2 条 |
| C | 警告并计入汇总 | 第 3 条 |

顺序来自固定回归测试。它先在夹具中生成声明和清单，再以 `--check --json` 比对当前文件。人读输出通过日志调用断言，机器模式验证只输出一份 JSON，字段仍为 `ok`、`complete`、`files`、`diagnostics`、`warnings`、`manifest`，三个警告按上表顺序出现。这个夹具的 `manifest` 字段来自显式传入的 `--write-manifest`，并非每次调用都必须有。普通的 dev 预检使用汇总信息，`vext typegen` 或开启详细生命周期日志时可以定位相应文件。

验证这个规则还需要一个能推翻它的反例。公开源码索引测试让导入名存在竞争绑定，再将它写进同样形状的默认导出。结果记录 `ambiguous-factory-binding`，不会降到纯工厂信息。类型导入、条件表达式、局部工厂或相对导入在这些夹具中记作 `opaque-plugin-export`。这些源码片段用于考察分类保守性。有的片段本来就会被类型检查拒绝，不能因为解析器能读取它就把它当成有效模块。保留反例可以防止后来有人只用字符串匹配包名，悄悄把本来能发现的问题降级。

还有一种容易漏过的回归是跨文件归错因。设想工具在这些源码警告之前又加入一条配置诊断。若先保存索引、再把配置警告插到数组头部，旧索引就会指向另一条消息。后果不只是少报一条，可能是把提醒人去改应用代码的那条降成信息。维护者可以在测试里特意加一条与插件分类无关的警告，确认人读模式保留它，机器模式也保留它在数组中的位置。若以后需要合并多个扫描器的输出，再考虑给每条诊断引入稳定标识，而让终端按标识关联原因。

## 让自动化分别判断执行结果和分析覆盖

同一夹具给出的结果是 `ok: true`、`complete: false`。前者表示当次没有触发该命令的阻断条件。后者表示本次静态投影仍有缺口。生成器会先决定 `complete`，再检查生成文件、可选清单是否过期以及有没有错误级诊断，用这些条件决定 `ok`。`--check` 遇到输出缺失或字节不一致会标记过期，因此源码已能理解也可能无法通过产物检查。反过来，磁盘正好与不完整分析生成的候选一致，也不会把分析缺口补上。

**图 2 · 自动化消费结果时可以怎样判。** 教学决策图。这里以需要完整清单的自动化为例；团队可为只检查生成产物的新鲜度制定更窄的门槛。

~~~mermaid
flowchart TD
  accTitle: 先检查命令，再检查分析覆盖
  accDescr: 命令失败时处理诊断或过期输出。命令通过后再看静态投影是否完整。不完整的清单保留缺口，完整也只指静态范围。
  A["命令结果"] --> B{"ok？"}
  B -->|"否"| C["排查失败"]
  B -->|"是"| D{"complete？"}
  D -->|"否"| E["清单有缺口"]
  D -->|"是"| F["静态范围完整"]
  C ~~~ E
~~~

若 CI 只负责对比声明字节，可以按命令和文件状态检查，并把静态缺口留给下一步。如果另一个工具基于服务清单自动安排依赖，漏掉一个动态引用就可能改变判断。此时应单独要求 `complete`，或保留不完整标志并返回可核查的缺口清单。两种用途的门槛可以不同。直接统计终端出现多少个 `warning` 会把展示样式误当接口，空输出也可能只是汇总或过滤的结果。

在更简单的工具里，只要告警量不影响定位，统一显示并维持原结果也成立。如果需要对机器公开结构化原因，值得设计明确的版本演进和兼容期。调用插件去补足静态证据则引入另一组条件。安装、配置、环境副作用和运行时授权都要由独立路径处理。对这个案例，在保留原因的前提下调整终端显示，已经可以让操作者分辨先改哪个文件，同时让消费清单的程序继续看到所有缺口。

### 给「通过但不完整」留一条能跑的反例

在隔离目录检出固定提交后，可以用下列命令运行公开夹具。本轮用 Node.js 24.22.2、npm 11.19.1 和该提交的锁文件运行，两份测试文件合计 37 项通过。

~~~bash
npm ci --ignore-scripts
npm test -- test/unit/cli/typegen.test.ts \
  test/unit/tooling/project-index-source-view.test.ts
~~~

本轮又用相同的三个合成输入直调 CLI 命令函数，一项补充测试同时核对了终端两条警告、信息汇总涵盖的两个工厂文件、JSON 三条警告和状态位。再换一个只有静态配置、还未生成任何声明的临时项目，执行 `--check --json`。实测 `ok: false`、`complete: true`，检查失败源于产物缺失。准备自动化时，可以把这两组输入都放进测试，避免把两个布尔值压成一个成功字段。

与该提交绑定的公开 CI 有 19 个作业成功。上述本地结果覆盖的是版本固定的源码与合成项目，真实包分发、消费者安装解析和插件的运行时验收仍需分别核实。迁移这套做法时，先写一个「仅有预期的未知」和一个「同文件又有问题」的夹具，再跑人读模式与机器模式。让两个用例之间的差异直接约束过滤条件，比调低整类日志的级别更容易守住接口。

- [本次公开提交与变更范围](https://github.com/devcodex-labs/vextjs/commit/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58)
- [包工厂语法分类](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/src/tooling/project-index/package-factory.ts)
- [生成结果与完整性](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/src/tooling/typegen/index.ts)
- [实际 CLI 展示规则](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/src/cli/utils/typegen-warnings.ts)
- [双输出回归夹具](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/test/unit/cli/typegen.test.ts#L168-L229)
- [源码索引的分类反例](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/test/unit/tooling/project-index-source-view.test.ts#L50-L143)
- [Typegen 命令文档](https://github.com/devcodex-labs/vextjs/blob/a9df63dbdabbb61d872c006d4b4e86f4e6f82e58/website/docs/en/guide/cli.md)
- [对应源码的 CI 运行](https://github.com/devcodex-labs/vextjs/actions/runs/51802810289)
- [v2.2.2 发布记录](https://github.com/devcodex-labs/vextjs/releases/tag/v2.2.2)
- [Node.js 的 ESM 模块说明符](https://nodejs.org/download/release/v24.22.2/docs/api/esm.html#terminology)
