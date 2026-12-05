面向稳定业务快照、开发中的 Redis 持久化可恢复批处理 SDK。

## 用途与设计边界

适合按页生成收据或同步数据等要保存进度并从处理失败中恢复的场景。新版源码文档展示了 `createBatchQueue`、运行状态及持久化回调交付。业务快照仓储和幂等写入端由应用提供。

## 上手与兼容性

新版批处理 API 可在源码中查看，需要 Node.js 22+ 和 Redis 7.2+，并且必须能检查到 Redis 主节点的 `maxmemory-policy` 为 `noeviction`。支持直连和 Sentinel。已发布的 Queuebit 0.0.5 提供旧版 `createQueuebitClient`，要求 Node.js 20+。

源码示例还依赖同目录的 `receipt-domain.mjs` 和 `receipt-task.mjs`。接入业务时，请提供业务快照仓储和幂等写入端。`start` 只确认请求已受理，可用 `task.get(runId)` 查看运行状态和回调进度。执行与回调交付均为至少一次，业务需能处理重放。 [固定版本的批处理源码示例](https://github.com/devcodex-labs/queuebit/blob/144d77c3247ab16946d4955f377b6d2807dab94f/examples/batch-v2/quick-start.mjs) · [0.0.5 旧版 API](https://www.npmjs.com/package/queuebit/v/0.0.5)
