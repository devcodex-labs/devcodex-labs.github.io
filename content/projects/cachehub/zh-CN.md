为 Node.js 应用提供缓存存储及协调原语。

## 用途与设计边界

内存缓存适合本进程内的有界读取。读穿辅助函数和标签可用来集中处理缓存未命中与失效。应按数据作用域设计键，并判断是否需要协调多个进程。

## 上手与兼容性

正式包安装

```sh
npm install cache-hub@2.2.5
```

正式 npm 包名为 cache-hub，2.2.5 要求 Node.js 18+。内存方式无需 Redis。使用 Redis 功能需配置后端并满足可选 ioredis peer。TTL 和失效规则不能替代业务数据的权威存储。

```js
import { MemoryCache } from 'cache-hub';
const cache = new MemoryCache({ maxEntries: 100, defaultTtl: 15_000 });
await cache.set('public:daily-reports', ['weekday']);
console.log(await cache.get('public:daily-reports'));
```
