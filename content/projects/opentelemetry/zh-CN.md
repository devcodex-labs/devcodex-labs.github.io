为 Node.js 应用接入 HTTP 链路追踪、指标和日志关联的组件。

## 用途与设计边界

按应用框架选择适配器。在 Vext 中，SDK 与 exporter 初始化和请求观测属于不同阶段，需要明确服务身份和导出目标。采集范围及观测后端由应用自行决定。

## 上手与兼容性

正式包安装

```sh
npm install @devcodex/opentelemetry@2.2.0
```

2.2.0 要求 Node.js `^18.19.0 || >=20.6.0`，并声明 `vextjs` peer 为 `>=0.2.5`。所选 Node.js 版本还需满足 Vext 宿主的要求。将片段保存为 `src/plugins/otel.ts`，并指向已运行的 OTLP HTTP Collector。

```ts
import { opentelemetryPlugin } from '@devcodex/opentelemetry/vextjs';
export default opentelemetryPlugin({
  serviceName: 'reports-api', endpoint: 'http://127.0.0.1:4318', protocol: 'http'
});
```

如果宿主通过 `vext.otel.preloadSdk` 启用提前初始化，请在 `package.json` 的 `vext.otel.serviceName` 设置导出的 `service.name`。SDK Resource 在预加载阶段建立，插件里的 `serviceName` 配置运行时 tracer、meter 与 logger 的命名。 [Vext 启动与可观测配置](https://github.com/devcodex-labs/opentelemetry/blob/af03913e89a7dd595fcfa77e27bd6df0139cdb1f/README.md#vextjs)

应用退出时应等待已启动的 SDK 结束导出。由宿主创建的 SDK 仍由宿主负责关闭。接入前请核对[各框架适配器的生命周期](https://github.com/devcodex-labs/opentelemetry#readme)。
