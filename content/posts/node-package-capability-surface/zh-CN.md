---
id: "node-package-capability-surface"
slug: "node-package-capability-surface"
lang: "zh-CN"
title: "Node.js 包里写着支持 RPC，为什么实际导入失败？"
summary: "用 Commflow 0.0.2 区分能力描述、安装包导出与运行时，给版本化文档写一条可执行的反例。"
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "ai-engineering"
tags: ["validation","review"]
projects: ["commflow"]
featured: false
translationOf: {"id":"node-package-capability-surface","lang":"en"}
---

团队准备替换应用里的 HTTP 客户端。在一个通信库的 README 里，Request、SSE、RPC 和 Socket 都出现在功能表中。工程师复制 RPC 快速示例，编辑器也能找到仓库里的计划文档，安装指定版本后却导入失败。AI 编程工具同样可能把搜索得到的设计文档转成可执行调用。这里的问题不是文档写得够不够详细，而是读者能否从一段文档确定：描述的是这一版的实际接口、能读取的能力声明，还是以后才会装到用户环境的运行时。

公开的 Commflow 0.0.2 是一个可验证的示例。npm 登记的源提交为 `855b197`（2026 年 7 月 27 日）。安装后的入口可以读取通信通道的描述，并列出 request、sse、rpc、socket。具体的 outbound request、RPC 过程或 WebSocket 运行时没有从该版根入口发出。公开设计文档给规划中的 API 做了标记，还给用户留了当前可验证的快速入门。从调用方看，`rpc` 字段存在的含义是描述对象明白该通道；能不能创建客户端，要查当前实现和模块导出。

## 审查一个包时，先写下能力要怎样被调用

Node.js 中，包的 `exports` 指定消费者可以使用的公共入口和子路径。它也可以按加载条件选择不同目标。读源码文件知道作者如何组织构建，但 npm 只安装打包文件清单中带走的东西，Node 又以可访问的公共入口来解析包名。如果 types 指向的声明和运行时文件来自不同构建，编译通过仍可能在执行时缺少导出。相反，文件确实装进包也未必是公共入口，调用者对内部路径的依赖以后很难被维护者察觉并稳定支持。

**图 1 · 从找到名词到能运行。** 概念图。规划文本、描述数据和交付接口都能被机器读取，各自足以证明的事情不同。

~~~mermaid
flowchart TD
  accTitle: 从能力描述到消费者可执行接口
  accDescr: 当前文档给出入口和版本。安装包解析该入口后，还要验证符号可导入及最小行为能运行。
  A["文档中的能力名"] --> B["定位版本和安装包"]
  B --> C{"公共入口可解析？"}
  C -->|"否"| D["记录为规划或不可用"]
  C -->|"是"| E["验证导出符号"]
  E --> F["运行最小公开用例"]
~~~

下面是对已发布 Commflow 0.0.2 的最小消费者用例，无额外网络调用。若在 CI 验证设计中的导出没有被误写为当前 API，可另断言根入口缺少预期中的运行时函数，以及 `import('commflow/rpc')` 拒绝并返回 `ERR_PACKAGE_PATH_NOT_EXPORTED`。计划发布真正的 RPC 客户端时，应同步调整这个反向用例，让新增导出和首个公开成功例在同一次决策中变更。

~~~javascript
import assert from 'node:assert/strict';
import createManifest, { COMMFLOW_CHANNELS } from 'commflow';

assert.deepEqual(createManifest().channels, COMMFLOW_CHANNELS);
await assert.rejects(import('commflow/rpc'), {
  code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'
});
~~~

发布工程里可以同时保留两套成本不同的反馈。源码单元测试在工作区迅速定位实现变化；包消费测试从空目录安装真实归档，以实际支持的 Node 版本导入公共接口，再执行一个可识别的结果断言。若还支持 TypeScript，使用独立的消费者配置编译正例与预期失败的导入；如果声明支持多个模块系统，按承诺测试对应方式。别因为当前某个 Node 版本恰好能 `require` 一段 ESM，就自动扩大声明过的兼容性。公开的 Commflow 打包验证已经展示了从临时目录离线安装归档，然后检查默认、命名与包元数据导出的实现形式。作为补充，负向断言关注“路线图中的入口还未承诺”，与用归档摘要确认发布身份分工明确。

## 让版本化文档和 Agent 接受同一份契约

一种可实践的文档策略是，把稳定版的快速入门绑定到具体版本、导入路径和最小行为。在实际已发布的版本中，仅列可运行代码。预览页标清成熟状态和目标接口，把可执行探针作为升级条件。对给 AI 工具读取的数据，也提供类似的信息：能力名之外有对应提供者、接口版本、调用入口与状态。工具生成调用前可检查实际宿主是否提供能力。描述里写“planned”能帮助模型和人理解，真正的可执行门槛还应来自受支持的入口或注册结果。在 README 中给计划接口加更多示例是一项写作选择，只有读者也获得明确版本及反馈时才有益。

2026 年 12 月 25 日，在 Node.js 24.22.2 用独立消费者目录验证了 npm 的 0.0.2。根入口可导入默认工厂、同名的命名工厂和通道常量；元数据子路径可读版本。根入口枚举只有这三项导出，`commflow/rpc` 确实返回上述错误。证据支持这个包当前的装机接口，没有验证规划中的协议、性能、TypeScript 的全部消费配置或未来发布。随后审查同仓库较新的公开文档时，也要核对它是否指向同一个打包版本。源码树的 README 改得更清楚，用户仍需知道自己装到的是哪一份。

### 让失败消息说明下一步去哪里核对

实际排查时，先用干净消费者打印安装包的版本与解析入口。若模块根本找不到，先查安装目录、锁文件和执行工作目录。若报子路径未导出，查 `exports` 给出的公开路径和当前 SDK 版本；继续追问同名源码文件在哪，通常不能解除这类约束。若子路径可以加载，却缺少函数，核对运行时导出与类型声明是不是同一次构建。若函数能调用但返回了预料之外的结构，把问题交给最小行为探针。这个判断顺序适合维护文档的工程师，也适合让自动化客户端根据实际错误给出指引。

还要为升级和降级保留反例。比如一段示例在未来版本可运行，项目锁文件仍是前一版；把这两种环境交给同一个检查，在新版本验证预期结果，在旧版本验证错误明确指向版本或入口。给有条件导出的包再测试一个故意错误的加载条件，验证文档中声称的目标平台实际选对了文件。相比全量快照导出列表，针对确有承诺的公共符号做正例、给最容易误解的未发布入口做反例，失败信号更容易解释，也能避免把任何内部重构都当成破坏性变化。

如果你的项目正处在 API 演化中，先找一个会让读者误以为能运行的示例。把版本、入口和可观测输出连起来，增加一条安装后能运行的断言与一条相关反例。这样下一次更改文档、类型声明或打包入口时，读者与自动化工具都能从普通导入路径检查同一份承诺。

- [Commflow 0.0.2 npm 分发元数据](https://registry.npmjs.org/commflow/0.0.2)
- [对应提交的模块导出声明](https://github.com/devcodex-labs/commflow/blob/855b1973d16e6e6adc5fa48e3a3ac8ee3a04ce86/package.json)
- [对应提交的可用导出](https://github.com/devcodex-labs/commflow/blob/855b1973d16e6e6adc5fa48e3a3ac8ee3a04ce86/src/index.ts)
- [后续公开版本中的打包消费者检查](https://github.com/devcodex-labs/commflow/blob/ea840be74e417ebf814252dfc6b763fab1e66de5/scripts/verify-packed-consumer.mjs)
- [标为规划的 RPC 指南](https://github.com/devcodex-labs/commflow/blob/ea840be74e417ebf814252dfc6b763fab1e66de5/docs/en/rpc.md)
- [Node.js 24.22.2 包入口与子路径](https://nodejs.org/download/release/v24.22.2/docs/api/packages.html#package-entry-points)
