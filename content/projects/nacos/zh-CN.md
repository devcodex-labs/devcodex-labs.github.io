将 Nacos 服务发现、注册和远程配置接入 Vext 的插件。

## 用途与设计边界

已有 Nacos 安装可为 Vext 应用提供服务端点与远程配置。插件可在启动时注册本机服务，并在退出时清理订阅。命名空间和服务身份由宿主配置。

## 上手与兼容性

正式包安装

```sh
npm install @devcodex/nacos@0.3.0
```

0.3.0 支持 Node.js 18+，要求 VextJS ≥0.3.4。启动配置先于服务注册。单进程使用 `ready` 时，监听成功后才注册。Cluster worker 应由部署侧管理服务注册。

将片段保存到 Vext 应用的 `src/plugins/nacos.ts`。在宿主的 `config.nacos` 中配置可访问的 `serverAddr`，并至少设置一项功能选项，即用于服务发现的 `service`，或用于远程配置的 `config` / `configs`。 [Nacos 配置与插件注册](https://github.com/devcodex-labs/nacos/blob/b94772d4c87f91c7c28dc7458d2b5628ae88211a/README.md#L42-L101)

```ts
import { nacosPlugin } from '@devcodex/nacos';
export default nacosPlugin();
```
