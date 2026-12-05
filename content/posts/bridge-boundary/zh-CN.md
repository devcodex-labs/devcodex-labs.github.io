---
id: "bridge-boundary"
slug: "bridge-boundary"
lang: "zh-CN"
title: "ChatGPT 交互与本机执行在哪一层交接"
summary: "控制面传递请求、确认状态和证据，执行权限由本机保留。"
status: "published"
publishedAt: "2026-12-05"
author: "devcodex-labs"
category: "ai-engineering"
tags: ["review","routing"]
projects: ["codex-bridge"]
series: "system-boundaries"
seriesOrder: 3
featured: false
translationOf: {"id":"bridge-boundary","lang":"en"}
---
## 把交互路径和执行位置分开

对话适合承载意图、进度、确认请求和复审结果。真实工作区与能够改变文件的工具进程仍在本机。系统设计需要明确哪一层可以授予执行权限，哪一层负责转发请求。

在 Codex Bridge v1.0.0 中，ChatGPT 通过已授权的私有 Connector、其 Tunnel 和 Bridge 接入本机 Codex App Server。该连接由一位可信的本机操作者管理。共用 Connector 的对话处于同一个信任边界内，Thread 和 Turn ID 用于在该连接内关联请求与结果。

## 区分过程记录和真实结果

| 当前环节 | 建议核验的证据 |
| --- | --- |
| 已选择工作区 | Thread 的规范化 `cwd` 精确匹配一条 `allowedRoots` 配置，任务沙箱由原生 Codex 执行 |
| 已请求检查 | 本机命令确实执行且退出状态已记录 |
| 需要人工批准 | 卡片显示拟执行动作。选择 Allow 后，还须在本机 Bridge 控制台独立确认，Bridge 重新校验后才转发 |
| 工作完成 | 回传的结果能定位对应文件和验收记录 |

带 Thread 和 Turn 关联的回执可用来核对 Bridge 收到或转发的请求。再用本机命令结果或实际产物核对执行情况。启用原生 Codex 自动复审后，可由它处理符合条件的批准请求。

## 连接凭据留在使用它的环境

公开安装流程要求操作者已有可用的授权 Connector 和 Tunnel，并从本机设置入口输入凭据。公开架构资料可以说明连接和职责范围，同时避开凭据值、私有路径与工作区未公开内容。

只读复审和写入任务在每一步都应明确区分。重连后先从原请求和证据恢复实际进度，再判断是否还有获准的写操作。

## 分别验证本机就绪和远端可达

在本机安装并登录 Codex CLI 后，先核对 Bridge 配置，然后运行 `codex-bridge start`。在另一个 PowerShell 窗口运行 `codex-bridge doctor`。若启动时显式指定 `--config`，doctor 也使用同一个文件。核对报告里的沙箱和已授权目录是否符合任务范围，再从现有 ChatGPT Connector 检查远端就绪状态。

两项就绪检查通过后，可单独授权一项只读任务，让它返回固定标记 `BRIDGE-HELLO`。将已完成的原生 Turn 与可信的本机工具结果关联，核对其中的标记和实际退出状态。聊天回复里的标记本身不足以证明本机工具已执行。

## 来源

- [固定版本公开文档 2113369bfb87](https://github.com/devcodex-labs/codex-bridge/blob/2113369bfb87c681b3c18ab853098c8c5f63118f/README.md)
- [v1.0.0 的连接信任范围、目录限制与审批行为](https://github.com/devcodex-labs/codex-bridge/blob/2113369bfb87c681b3c18ab853098c8c5f63118f/docs/architecture.md#L27-L53)
- [GitHub v1.0.0](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.0.0)
