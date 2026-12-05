---
id: "quota-and-invalidation"
slug: "quota-and-invalidation"
lang: "zh-CN"
title: "将配额决策与缓存失效分开"
summary: "分别为访问准入与结果复用定义键、作用域与过期策略。"
status: "published"
publishedAt: "2026-12-05"
updatedAt: null
author: "devcodex-labs"
category: "application-data"
tags: ["data","validation"]
projects: ["flex-rate-limit","cachehub","response-cache-kit"]
series: "system-boundaries"
seriesOrder: 7
featured: false
translationOf: {"id":"quota-and-invalidation","lang":"en"}
---

## 先定义两类存续时间

公开目录接口可以允许每个租户在滚动的一分钟内请求十二次，同时将目录缓存十五秒。额度窗口决定请求能否进入，缓存 TTL 决定已有结果能复用多久。

## 为两种决策使用独立键

在新进程中用 ES 模块运行以下示例，依赖 `flex-rate-limit@2.2.5` 和 `cache-hub@2.2.5`。限流器使用默认滑动窗口，每个获准请求都计入额度，含缓存命中。显式删除模拟目录写入成功后的失效操作，紧接着直接读缓存即可检查未命中，无需调用请求处理器。

```js
import assert from 'node:assert/strict';
import { RateLimiter } from 'flex-rate-limit';
import { MemoryCache } from 'cache-hub';

const limiter = new RateLimiter({ windowMs: 60_000, max: 12 });
const cache = new MemoryCache({ maxEntries: 100, defaultTtl: 15_000 });
const key = 'catalog:public:v1';
const tenantA = 'quota:tenant-a:catalog';
await cache.set(key, ['quarterly']);

for (let request = 1; request <= 12; request++) {
  assert.equal((await limiter.check(tenantA)).allowed, true);
  assert.deepEqual(await cache.get(key), ['quarterly']);
}

assert.equal(await cache.del(key), true);
assert.equal(await cache.get(key), undefined);
const next = await limiter.check(tenantA);
assert.equal(next.allowed, false);
assert.ok(next.retryAfter > 0);
assert.equal((await limiter.check('quota:tenant-b:catalog')).allowed, true);
console.log('12 cache hits, 1 cache miss after deletion, tenant A denied, tenant B allowed');
```

本机实测前十二次均命中缓存，删除后未命中，租户 A 的第十三次请求被拒绝并收到正数的等待时长，租户 B 的第一次请求获准。

## 显式决定多实例行为

删除后，下一个获准的请求可从数据源重新读取目录。TTL 到期也会触发回源。租户 A 仍需等窗口腾出额度。

内存后端按进程隔离。多实例共用额度时，需要统一配额键规则并使用共享原子后端，例如 `RedisStore`。用 Response Cache Kit 管理 HTTP 快照时，应按决定响应版本的请求头划分应用缓存键，必要时还要按用户或租户身份划分。失效标签与配额键各自管理。

## 来源

- [固定版本公开文档 fb0719237fb7](https://github.com/devcodex-labs/flex-rate-limit/blob/fb0719237fb7db721464aff63a91a27ac16ce13a/README.md)
- [flex-rate-limit@2.2.5](https://www.npmjs.com/package/flex-rate-limit/v/2.2.5)
- [CacheHub 2.2.5 的 TTL、删除和未命中行为](https://github.com/devcodex-labs/cacheHub/blob/f86c89c9352aed4632e0425b28eb701f3859d586/README.md#L300-L334)
- [cache-hub@2.2.5](https://www.npmjs.com/package/cache-hub/v/2.2.5)
- [固定版本公开文档 95e3b1f02364](https://github.com/devcodex-labs/response-cache-kit/blob/95e3b1f023641665b725de981eb78609ba9dd5ca/README.md)
- [response-cache-kit@1.2.2](https://www.npmjs.com/package/response-cache-kit/v/1.2.2)
