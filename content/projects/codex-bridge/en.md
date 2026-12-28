Send work from ChatGPT to Codex on your computer or server, track progress and resume the same session.

## Getting started and compatibility

Install the package on Windows or Ubuntu with Node.js 22.13+, npm and a signed-in Codex CLI. Windows also requires PowerShell. macOS is available as a source preview.

```sh
npm install -g @devcodex/codex-bridge@1.2.12
codex-bridge --version
```

Follow the [platform guide](https://github.com/devcodex-labs/codex-bridge/blob/main/docs/support-matrix.md) to configure your private connection. Review workspace access before running `codex-bridge start`. Use `codex-bridge doctor` in another terminal to check the local components.

## Use cases and boundaries

Use an existing private Connector and Tunnel to relay scoped work and progress between ChatGPT and local Codex. This keeps tool execution, sandbox enforcement and native approvals with Codex and the operating system. Chats using the same private Connector share one trust boundary. [Bridge architecture and trust boundary](https://github.com/devcodex-labs/codex-bridge/blob/839b0d88ca44b3dc21ad26063de8ad87e1fb2040/docs/architecture.md#trust-boundary-and-public-diagnostics)

## Public contribution record

Rocky updated the architecture documentation for native input and the trust boundary, and published the v1.0.0 release. [GitHub commit and authorship](https://github.com/devcodex-labs/codex-bridge/commit/839b0d88ca44b3dc21ad26063de8ad87e1fb2040)
