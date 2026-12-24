用同一套路由模型开发 HTTP API 和服务端 React 页面。

## 快速开始

创建项目并启动开发服务。

```sh
npx vextjs@2.2.2 create my-app
cd my-app
npm run dev
```

## 设计思路

页面和 API 可以复用同一个服务。路由拿到数据后，再决定返回 HTML 还是 JSON。

[让 HTML 与 JSON 共享同一套路由模型 ↗](/zh/blog/one-route/)

## 用途与设计边界

适合需要用页面和 API 提供同一资源的项目。URL 注册、校验和可复用服务共用一套模型。Native 全栈脚手架把 URL 入口统一放在 `src/routes/`，处理器可用 `res.render` 渲染 React 页面。 [固定版本的路由与前端目录说明](https://github.com/devcodex-labs/vextjs/blob/0d9cff617631e07174004d427a0f75b58618db8f/website/docs/zh/guide/project-structure.md)

## 上手与兼容性

在 Node.js 24.22.2 下验证。打开 `http://localhost:3000/` 查看首页。已有项目可执行 `npm install vextjs@2.2.2`。

## 公开贡献记录

Rocky 的公开脚手架提交将生成的本地配置与引导配置分开。 [GitHub 提交与作者记录](https://github.com/devcodex-labs/vextjs/commit/0d9cff617631e07174004d427a0f75b58618db8f)
