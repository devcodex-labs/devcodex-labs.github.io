从 ChatGPT 把任务交给本机或服务器上的 Codex，查看进度并继续原会话。

## 上手与兼容性

在 Windows 或 Ubuntu 上安装发行包。需要 Node.js 22.13+、npm 和已登录的 Codex CLI。Windows 还需要 PowerShell。macOS 暂以源码预览方式提供。

```sh
npm install -g @devcodex/codex-bridge@1.2.12
codex-bridge --version
```

按照[平台支持说明](https://github.com/devcodex-labs/codex-bridge/blob/main/docs/support-matrix.zh-CN.md)配置私有连接，检查允许访问的工作区，再运行 `codex-bridge start`。在另一个终端运行 `codex-bridge doctor` 检查本机组件。

## 用途与设计边界

使用已有的私有 Connector 和 Tunnel，在 ChatGPT 与本机 Codex 间转送指定范围的任务与进展。工具执行、沙箱控制与原生审批由本机 Codex 和操作系统处理。使用同一个私有 Connector 的会话共享同一信任边界。 [Bridge 架构与信任边界](https://github.com/devcodex-labs/codex-bridge/blob/839b0d88ca44b3dc21ad26063de8ad87e1fb2040/docs/architecture.zh-CN.md)

## 公开贡献记录

Rocky 更新了原生输入与信任边界的架构文档，并发布 v1.0.0。 [GitHub 提交与作者记录](https://github.com/devcodex-labs/codex-bridge/commit/839b0d88ca44b3dc21ad26063de8ad87e1fb2040)
