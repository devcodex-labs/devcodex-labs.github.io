---
id: "one-route"
slug: "one-route"
lang: "zh-CN"
title: "让 HTML 与 JSON 共享同一套路由模型"
summary: "渲染该在哪里分流，以及怎样验证共用的请求生命周期。"
status: "published"
publishedAt: "2026-12-05"
author: "devcodex-labs"
category: "application-data"
tags: ["routing","validation"]
projects: ["vextjs","schema-dsl"]
series: "system-boundaries"
seriesOrder: 1
featured: true
translationOf: {"id":"one-route","lang":"en"}
---
## 把变化限制在契约附近

一个小功能常从 API 开始，随后补上页面。如果两个入口各自解释参数、权限和错误，同一资源就可能出现两种行为。可以把共同逻辑放在请求生命周期中。路由识别资源，服务执行查询，最后一层才决定输出 JSON 还是 HTML。

VextJS 文档把 JSON 与 React SSR 处理器放在同一个路由目录。两个处理器可调用同一个服务，再选择响应形式。校验、OpenAPI 与客户端类型由路由契约衔接，这使得变更范围更容易核对。

## 通过两个处理器验证同一个服务

VextJS 2.1.0 的 `fullstack-react` 脚手架使用 native 适配器，在 `defineRoutes` 中注册两条路由。两者都调用 `app.services.example.greeting('Vext')`，再分别用 `res.render` 或 `res.json` 输出。复现时，先在当前终端将 `VEXT_PACKAGE` 设置为 `2.1.0`，执行 `npx vextjs@2.1.0 create route-demo --template fullstack-react --adapter native`。进入项目后执行 `npm run build` 与 `npm start -- --host 127.0.0.1`，再按启动日志中的回环端口发出以下请求。

| 请求 | 本机 2.1.0 生产构建样例实测结果 |
| --- | --- |
| `GET /` | 200，HTML 包含 `Hello, Vext!` |
| `GET /api/hello` | 200，JSON 的 `data.message` 为 `Hello, Vext! Welcome to vext.` |
| `GET /unregistered-example/` | 404，路径没有注册处理器 |

实现自己的资源查询时，用同一个有效 ID 分别访问两个入口，在 HTML 和 JSON 中核对它们是否指向同一条记录。用格式错误的 ID 测路由校验，再用格式正确但没有对应记录的 ID 单独测试应用层 404。

## 在展现层做快照

站点可以增加独立的导出步骤。在本机启动固定版本的应用，按清单逐条请求页面，保存得到的 HTML 和获准资源。路由契约定义可以接收的输入，导出清单决定哪些具体路径会生成静态页。

分别从 SSR 和纯静态服务直达一条清单内的深层路径，例如 `/zh/blog/one-route/`。检查状态 200、中文正文、带尾斜杠的规范路径和资源请求。按站点重定向规则核对无尾斜杠的 URL，再请求 `/zh/blog/unregistered-example/` 这类未列入清单的路径，确认返回真实 404。发布前检查导出文件是否含有私有预览数据。

静态快照适用于按版本维护且无需会话的页面，可以省去在线渲染进程。内容更新后需要重新构建。涉及登录、用户数据或实时写入的功能仍须有服务端策略。

## 来源

- [固定版本公开文档 28ec24dfed6a](https://github.com/devcodex-labs/vextjs/blob/28ec24dfed6ac02da8824e15964a36baddf2acb0/README.md)
- [VextJS 2.1.0 脚手架路由实现](https://github.com/devcodex-labs/vextjs/blob/28ec24dfed6ac02da8824e15964a36baddf2acb0/src/cli/create.ts#L884-L922)
- [VextJS 2.1.0 脚手架依赖版本设置](https://github.com/devcodex-labs/vextjs/blob/28ec24dfed6ac02da8824e15964a36baddf2acb0/src/cli/create.ts#L132-L190)
- [GitHub v2.1.0](https://github.com/devcodex-labs/vextjs/releases/tag/v2.1.0)
- [固定版本公开文档 0c5d600e3c24](https://github.com/devcodex-labs/schema-dsl/blob/0c5d600e3c24814a714ec94a3ed7629835c6b0b7/README.md)
- [GitHub v3.0.5](https://github.com/devcodex-labs/schema-dsl/releases/tag/v3.0.5)
