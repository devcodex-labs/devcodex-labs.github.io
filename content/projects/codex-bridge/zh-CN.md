让获授权的 ChatGPT 连接与本机 Codex App Server 协作的 Windows 桥接工具。

## 用途与设计边界

使用已有的私有 Connector 和 Tunnel，在 ChatGPT 与本机 Codex 间转送指定范围的任务与进展。工具执行、沙箱控制与原生审批由本机 Codex 和操作系统处理。使用同一个私有 Connector 的会话共享同一信任边界。 [Bridge 架构与信任边界](https://github.com/devcodex-labs/codex-bridge/blob/839b0d88ca44b3dc21ad26063de8ad87e1fb2040/docs/architecture.zh-CN.md)

## 上手与兼容性

v1.0.0 要求 Windows 11、PowerShell 7.2+、带 npm 的 Node.js 22.13+，以及已安装并登录的本机 Codex CLI。操作者须已有获授权的私有 Connector 和 Tunnel。

1. 下载 v1.0.0 安装包，核对 SHA-256 与发布页一致，再按发布说明离线安装。运行 `codex-bridge --version` 核对版本。 [v1.0.0 安装包与 SHA-256](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.0.0)
2. 核对所用的沙箱与 `allowedRoots`，再运行 `codex-bridge start`。未缓存 Tunnel Runtime 时，首次启动需要联网下载。若提示输入 Tunnel 凭据，请在本机 PowerShell 中输入。 [v1.0.0 启动流程](https://github.com/devcodex-labs/codex-bridge/blob/2113369bfb87c681b3c18ab853098c8c5f63118f/README.md#quick-start)
3. 在第二个 PowerShell 窗口运行 `codex-bridge doctor` 检查本机组件。然后打开已启用私有 Connector 的 ChatGPT，询问「检查我的 Codex Bridge 是否就绪」，确认 Connector 能访问 Bridge。

## 公开贡献记录

Rocky 更新了原生输入与信任边界的架构文档，并发布 v1.0.0。 [GitHub 提交与作者记录](https://github.com/devcodex-labs/codex-bridge/commit/839b0d88ca44b3dc21ad26063de8ad87e1fb2040)
