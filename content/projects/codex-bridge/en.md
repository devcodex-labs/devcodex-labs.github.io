A Windows bridge from an authorized ChatGPT connection to the local Codex App Server.

## Use cases and boundaries

Use an existing private Connector and Tunnel to relay scoped work and progress between ChatGPT and local Codex. This keeps tool execution, sandbox enforcement and native approvals with Codex and the operating system. Chats using the same private Connector share one trust boundary. [Bridge architecture and trust boundary](https://github.com/devcodex-labs/codex-bridge/blob/839b0d88ca44b3dc21ad26063de8ad87e1fb2040/docs/architecture.md#trust-boundary-and-public-diagnostics)

## Getting started and compatibility

v1.0.0 requires Windows 11, PowerShell 7.2+, Node.js 22.13+ with npm, an installed and signed-in Codex CLI, and an existing authorized private Connector and Tunnel.

1. Download the v1.0.0 tarball, match its SHA-256 to the release page, and follow the offline installation instructions. Then check the package with `codex-bridge --version`. [v1.0.0 installer and SHA-256](https://github.com/devcodex-labs/codex-bridge/releases/tag/v1.0.0)
2. Review the selected sandbox and `allowedRoots`, then run `codex-bridge start`. If the Tunnel Runtime is uncached, the first start needs network access to download it. Enter any requested Tunnel credentials locally in PowerShell. [v1.0.0 startup procedure](https://github.com/devcodex-labs/codex-bridge/blob/2113369bfb87c681b3c18ab853098c8c5f63118f/README.md#quick-start)
3. In a second PowerShell window, run `codex-bridge doctor` to check local components. Then open ChatGPT with the private Connector enabled and ask “Check whether my Codex Bridge is ready” to check that the Connector can reach Bridge.

## Public contribution record

Rocky updated the architecture documentation for native input and the trust boundary, and published the v1.0.0 release. [GitHub commit and authorship](https://github.com/devcodex-labs/codex-bridge/commit/839b0d88ca44b3dc21ad26063de8ad87e1fb2040)
