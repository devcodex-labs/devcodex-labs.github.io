---
id: "dev-event-stream-shutdown"
slug: "dev-event-stream-shutdown"
lang: "zh-CN"
title: "开发服务器重启时，哪些连接应该先结束？"
summary: "以 VextJS 2.2.4 的可复核案例拆解开发事件流、在途请求和应用流的关闭次序。"
status: "published"
publishedAt: "2026-12-27"
author: "devcodex-labs"
category: "application-data"
tags: ["streaming", "observability"]
projects: ["vextjs"]
featured: false
translationOf: {"id":"dev-event-stream-shutdown","lang":"en"}
---

改完开发配置后，旧进程要退出，新进程才能用新配置接管。此刻同一端口上可能有三个请求：浏览器等下一次前端构建通知，调试工具等当前查询的 JSON，页面上的导出功能还在写最后一段内容。如果关机只等所有响应自己结束，浏览器的开发通知可以一直等下去。如果直接断开全部连接，已经处理到一半的查询和导出也会受到影响。关机需要知道每个响应由谁结束。

VextJS 2.2.4 给出了一个可检查的实例。开发服务器通过服务器发送事件（SSE）向浏览器推送前端构建和刷新消息。这个传输仍是一条活跃的 HTTP 响应，常态下没有固定的最后一条消息。当配置修改触发冷重启，也就是替换开发子进程，旧进程可以主动结束自己创建的通知流，然后让应用请求沿用已有的优雅关闭流程。这个变化于 2026 年 12 月 27 日进入 2.2.4 正式发布。npm 的 `latest` 指向同一版本，下文固定到发布标签解析出的源码 `440a209`。

## 一个连接保持打开，需要分辨它在等什么

这里的区分依据是资源归属。开发事件总线创建并登记自己的 `PassThrough` 流，知道怎样给这些响应发出结束。普通路由处理器则在业务逻辑完成后产生响应。应用也可以用 SSE 提供一条有限的输出，例如发送若干条调试记录后结束。它和开发通知使用同一种媒体类型，完成条件却由应用定义。若扫描所有 `text/event-stream` 响应并统一关闭，有限的应用流也会被截断。根据流的创建方登记和释放资源，HTTP 适配器无须理解每个业务协议。

Node.js 的 `server.close()` 停止接受新连接，并关掉符合其语义的空闲连接。一个已经打开的事件响应仍在等待发送后续数据，调用这个方法不会给流的生产者补上“完成”信号。把关机等待时间调长，也无法让只等未来构建通知的响应自然结束。反过来，`closeAllConnections()` 这样的强制关闭会影响活跃的 HTTP 连接。它所解决的是到期回收，与让某一组工具流按协议结束是两项操作。

**图 1 · 按响应的所有者安排关闭。** 机制示意。开发总线主动结束它登记的响应。应用请求继续交给通用关闭流程处理，等待仍有截止时间。

~~~mermaid
flowchart TD
  accTitle: 开发工具流与应用响应各自收尾
  accDescr: 开发总线只结束自己登记的流。普通 HTTP 和应用流保持原有关闭，已接收请求在共享期限内收尾。
  Q{"谁管理响应？"}
  Q --> B["开发事件总线"]
  Q --> A["业务处理器"]
  B --> C["结束工具流"]
  A --> D["按期收尾"]
~~~

## 关闭旧流，还要管已经在途的订阅

开发 worker 到达资源清理阶段后，先关闭前端事件总线，再调用应用的 shutdown，最后释放编译器。源码还在总线关闭前等待现有的开发操作和重载收束。因此，不能把“收到重启信号”当成所有清理都已立即开始，也不能把应用 shutdown 的期限当成整个开发重启的耗时。总线的 `close()` 先标为关闭，再清空用于新订阅的最近事件，结束已登记的流并清空集合。之后发布操作直接返回。通用关闭继续管理剩余请求、钩子和共享期限。

遗漏一处准入检查，就会让旧进程在清空集合之后重新挂上一条流。HTTP 请求可能已经被接收，处理器却刚好在总线关闭之后才运行。2.2.4 的处理器仍以 SSE 格式应答这种请求，并发出 `retry: 500` 行，表示 500 毫秒的重连间隔。它设置 `Connection: close`、结束响应，且从未把该流加入订阅集合。于是旧总线既能主动结束存量响应，也不会为晚到的请求创建新的长期订阅。该路径描述的是已经走到处理器的请求。监听端口关闭之后发起的新 TCP 连接也可能直接失败。

下面摘自固定源码中处理器的末尾。省略了请求匹配、客户端登记和其他头部，保留晚到响应的关键动作。

~~~typescript
res
  .setHeader("Cache-Control", "no-store")
  .setHeader("Connection", closed ? "close" : "keep-alive")
  .setHeader("X-Accel-Buffering", "no")
  .stream(stream, "text/event-stream; charset=utf-8");

stream.write("retry: 500\n\n");
if (closed) stream.end();
~~~

**图 2 · 清空旧订阅后可能还有请求抵达。** 合成时序。上方是已登记的流，下方是进入 HTTP 管线后才到达处理器的订阅，两者都可以在旧进程结束前完成响应。

~~~mermaid
sequenceDiagram
  accTitle: 现有和晚到的开发订阅如何结束
  accDescr: 浏览器连接旧总线。开发 worker 关闭总线，已登记的流结束。早已接收的另一请求随后到达处理器，只得到短响应。
  participant W as 工作者
  participant B as 客户端
  B->>W: 订阅 A
  B->>W: 收到 B
  W->>W: 关闭总线
  W-->>B: A 结束
  W->>W: 处理 B
  W-->>B: B 短响应结束
  Note over W: HTTP 排空
~~~

## 重启成功要看响应和进程的两份证据

公开的 CLI 集成测试在环回地址启动框架，把配置里的应用名从 `before` 改成 `after`，用 `/health` 核对名称与进程标识。它在改配置前建立一条开发事件订阅，在替换进程后再建一条，随后给开发 CLI 发送 `SIGTERM`。两条响应正文都以 “retry: 500 加两个换行” 完整结束，读取 Promise 都成功兑现。替换前后 PID 不同，最终 CLI 退出码为 0，停机后的健康请求连接失败。测试还单独访问一个应用自己定义的有限 SSE 路由 `/finite`，检查响应为 “data: ready 加两个换行”。这条路由是在触发重启前读完的，覆盖的是业务 SSE 保持原有行为，重启中的并发顺序还需要另一条断言。

晚到请求用单元测试单独控制次序。先调用总线的 `close()`，再直接调用中间件，收集替身响应交出的真实 Node 流。它断言 `Connection: close`、登记数为零、正文读到末尾。这样可以稳定检验竞态中的处理器语义，避免在真实端口上靠睡眠去猜请求到达时刻。两类测试各有用途：真实 CLI 测试证明工作进程替换和网络响应发生了，替身测试把那个窄时间窗固定下来。一个成功的 `200` 只能说明响应已开始，读完正文才证明测试要求的流确实结束。

本轮加了一条真正重叠的环回实验，只用 Native 适配器和合成业务路由。启动普通查询 `/query`，确认处理器已进入，再打开 `/export` 并读到第一段 `data: first`。两个处理器都在等待测试放行。接着向 CLI 发送 `SIGTERM`，开发流正文已经完整读完，CLI 仍在运行，查询还没有结果。写入放行标记后，查询得到 `{"status":"done"}`，导出继续返回 `data: last` 并读到响应尾部。CLI 最后以 0 退出。放行前后的直接观测把“能正常响应”和“关机期间能正常收尾”区分开，也给按内容类型统一关闭的方案提供了反例。

在独立目录检出发布提交并安装锁文件依赖，可以用下列命令复跑两组公开测试。本轮使用 Node.js 24.22.2、npm 11.19.1。四项事件总线测试通过，Native、Hono、Fastify、Express、Koa 五种适配器的 CLI 回归也全部通过。上述额外实验同样通过，由相同版本的构建产物驱动，覆盖了一个适配器上的受控并发路径。

~~~bash
npm ci --ignore-scripts
npm run build
npm test -- test/unit/frontend-runtime.test.ts \
  -t "frontend dev event bus"
npm test -- test/integration/dev-owner.test.ts \
  -t "finishes dev SSE"
~~~

## 给关闭策略留出可验证的边界

迁移到自己的开发工具时，可以先让各生产者拥有显式的关闭句柄，再决定宿主先关闭谁。若只有有限的 HTTP 响应，现成的优雅关闭和明确期限通常足够。若加入长期存活的热更新连接，给该生产者一个关闭态，在同一个准入条件下处理存量和晚到者。可以把“总线已关闭、登记数归零、两个响应已读完、替换 worker 已就绪”作为测试断言。把终止后的连接数与实际响应的读完结果分开观测，能区分仍在工作的业务请求、漏登记的工具流，以及新的进程尚未就绪。验收时可再加入一个始终不放行的假业务处理器，用它检验截止时间和超时回收这一条独立路径。客户端在到期时断开，只说明响应未正常送达，后端操作是否已提交需要应用自己的状态证据。

应用长期流仍要自行定义关机时发送最后状态、传递迁移提示，还是结束后由客户端获取快照。若等待越过宿主期限，就按宿主支持的超时回收路径处理。业务事件是否需要游标、保留和补发，是该协议自己的约定。这里给出的证据只覆盖有明确所有者的开发通知、环回上的冷重启，以及合成业务输出。它没有测量公网代理、浏览器重连耗时、慢客户端或生产部署中的数据连续性。

- [VextJS 2.2.4 发布说明](https://github.com/devcodex-labs/vextjs/releases/tag/v2.2.4)
- [npm 2.2.4 版本记录](https://registry.npmjs.org/vextjs/2.2.4)
- [开发事件总线源码](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/src/frontend/runtime/dev-events.ts)
- [开发 worker 关闭次序](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/src/lib/dev/dev-bootstrap.ts#L1226-L1256)
- [应用的统一关闭期限](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/src/lib/app.ts#L556-L635)
- [五种适配器的 CLI 回归](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/test/integration/dev-owner.test.ts#L72-L208)
- [关闭后到达的订阅测试](https://github.com/devcodex-labs/vextjs/blob/440a209381202233162adc2eab2ee5d2930ab37c/test/unit/frontend-runtime.test.ts#L463-L489)
- [Node.js HTTP 关闭契约](https://nodejs.org/download/release/v24.22.2/docs/api/http.html#serverclosecallback)
- [WHATWG SSE 重连间隔](https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation)
