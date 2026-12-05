用于 Node.js 单向服务端事件流的框架无关助手。

## 用途与设计边界

宿主保留自己的 HTTP 路由，并把仍然打开的响应交给 SSEKify。库按用户或房间组织连接，也可为慢连接排队。单进程可用内存方式，多实例广播需显式接入可选的 Redis Pub/Sub 适配器。

## 上手与兼容性

正式包安装

```sh
npm install ssekify@0.1.6
```

按包元数据要求 Node.js 16+。示例假定请求已通过认证，并且注册须发生在写入响应头或正文之前。`sendToUser` 只推送到当前实例。SSE 是单向事件流，认证、代理超时和离线持久投递由应用处理。

```js
import { SSEKify } from 'ssekify';
const events = new SSEKify({ keepAliveMs: 15_000 });
// 在已认证的 GET 处理器中使用仍打开的 Node 响应。
events.registerConnection(subjectId, response);
// 状态变化时，由应用发出事件。
events.sendToUser(subjectId, { state: 'ready' }, { event: 'job-status' });
```
