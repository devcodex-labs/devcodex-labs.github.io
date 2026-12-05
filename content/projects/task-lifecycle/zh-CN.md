以 Markdown 为主、用于功能变更、缺陷和文档任务的治理流程。

## 用途与设计边界

适合需要明确确认点、并把任务交接给下一会话的场景。先识别请求范围，再记录验证结果及证据位置。实际工具和权限仍由宿主负责。

## 上手与兼容性

按宿主选择 v0.3.3 安装步骤。发布页还提供 `SHA256SUMS` 用于核对插件 ZIP。安装后请打开新会话，确认宿主已启用该技能。 [v0.3.3 宿主安装指南](https://github.com/devcodex-labs/task-lifecycle/blob/cf87e79818a1f05c43c801c0cd5f19c2d38ec0e7/README.md#L60-L100) · [v0.3.3 插件 ZIP](https://github.com/devcodex-labs/task-lifecycle/releases/download/v0.3.3/task-lifecycle-0.3.3-plugin.zip)

> 用 Task Lifecycle 规划一个缺陷修复任务。先复现并记录失败现象，然后暂停，等确认后再改代码。
