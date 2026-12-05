在框架处理器旁缓存完整 HTTP 响应快照的组件。

## 用途与设计边界

适合多个请求会重复计算同一响应的场景，可复用状态码、响应头和正文。过期时间、响应变体和用户分区需要显式确定。加载和框架响应由宿主负责。

## 上手与兼容性

正式包安装

```sh
npm install response-cache-kit@1.2.2
```

要求 Node.js 18+。下例用于公开目录。在库中设置 `vary: ['accept-language']`，并把原始 `request.headers` 交给 `cache.handle()`，这样缓存键会包含 `Accept-Language` 的值。HTTP 响应头 `Vary: Accept-Language` 告诉下游 HTTP 缓存按语言匹配响应。应用缓存键由库自己的 `vary` 选项决定。

```ts
import { createResponseCache } from 'response-cache-kit';
const cache = createResponseCache({ ttl: 2_000, vary: ['accept-language'] });

// 在宿主的异步 GET 处理器中，按请求语种加载目录。
const result = await cache.handle({ method: request.method, url: request.url, headers: request.headers },
  async () => ({
    status: 200,
    headers: { 'content-type': 'application/json', vary: 'Accept-Language' },
    body: await loadCatalog(request)
  }));
```

只初始化一次 `cache`，再由宿主框架发送返回的响应。本地用 1.2.2 在缓存有效期内对同一 URL 依次请求 `en`、`zh-CN`、`en`、`zh-CN`，两种语言首次均未命中，重复请求均命中各自的缓存。用户或租户专属响应需要传入 `partitionKey` 并明确缓存策略。 [1.2.2 发布归档](https://registry.npmjs.org/response-cache-kit/-/response-cache-kit-1.2.2.tgz)
