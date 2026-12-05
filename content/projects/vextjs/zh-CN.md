让 HTTP API 与服务端 React 页面共用路由模型的 TypeScript 框架。

## 用途与设计边界

适合需要用页面和 API 提供同一资源的项目。URL 注册、校验和可复用服务共用一套模型。Native 全栈脚手架把 URL 入口统一放在 `src/routes/`，处理器可用 `res.render` 渲染 React 页面。 [固定版本的路由与前端目录说明](https://github.com/devcodex-labs/vextjs/blob/0d9cff617631e07174004d427a0f75b58618db8f/website/docs/zh/guide/project-structure.md)

## 上手与兼容性

若要在已有项目中添加 VextJS，可安装正式包。

```sh
npm install vextjs@2.1.0
```

在 Node.js `^20.19.0 || >=22.12.0` 环境下运行以下命令，可以创建使用全栈 React 和 Native 适配器的 TypeScript 新项目。

```sh
npx vextjs@2.1.0 create my-app
cd my-app
npm run dev
```

打开 `http://localhost:3000/` 检查脚手架首页。运行时路由、水合以及静态部署应分别在实际使用环境验证。 [v2.1.0 发布版 README](https://github.com/devcodex-labs/vextjs/blob/28ec24dfed6ac02da8824e15964a36baddf2acb0/README.md) · [后续源码固定版 README](https://github.com/devcodex-labs/vextjs/blob/6a20c5ffee65078bc5c496d827a8fe0320481a74/README.md)

## 公开贡献记录

Rocky 的公开脚手架提交将生成的本地配置与引导配置分开。 [GitHub 提交与作者记录](https://github.com/devcodex-labs/vextjs/commit/0d9cff617631e07174004d427a0f75b58618db8f)
