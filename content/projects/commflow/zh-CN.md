用于描述 Node.js 通信产品规划中各通道的已发布清单组件。

## 用途与设计边界

当前根入口输出机器可读的描述，列出请求、SSE、RPC、Socket 通道及预期的集成方向。可以读取清单中的描述符，传输选型仍由应用自行决定。

## 上手与兼容性

正式包安装

```sh
npm install commflow@0.0.2
```

要求 Node.js 20+。正式包 0.0.2 提供的是清单接口。四类通道的运行时客户端仍属规划。示例只读取元信息，不发起网络请求。

```js
import { createCommflowManifest } from 'commflow';
const manifest = createCommflowManifest();
console.log(manifest.descriptors.map(channel => [channel.name, channel.streaming]));
```
