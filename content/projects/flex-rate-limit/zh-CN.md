使用可替换计数后端的 Node.js 限流决策引擎。

## 用途与设计边界

适合需要让 HTTP 处理器与后台任务共用同一额度的服务。核心检查返回准入结果、剩余额度和重试时机。支持固定窗口、滑动窗口、令牌桶和漏桶。由宿主选择限流键并把决策映射到响应。

## 上手与兼容性

正式包安装

```sh
npm install flex-rate-limit@2.2.5
```

要求 Node.js 18+。内存计数仅限当前进程。多实例共用额度需要 Redis 或显式配置的 cache-hub 原子后端。示例使用内存。

```js
import { RateLimiter } from 'flex-rate-limit';
const limiter = new RateLimiter({ windowMs: 60_000, max: 12 });
const decision = await limiter.check('tenant:acme:exports');
console.log(decision.allowed, decision.remaining);
```
