用于结构化文档抽取及本地解析器扩展的 ESM 运行库。

## 用途与设计边界

应用可先用模型目录查看支持的输入类型，再选择服务商适配器发起抽取。结构化抽取接收 schema，并区分单项结果与整次拒绝。本地抽取有独立的解析器路径，应用可以分别管理本地文件与外部请求。

## 上手与兼容性

正式包安装

```sh
npm install @devcodex/extraction-runtime@1.0.2
```

要求 Node.js 20+，仅支持 ESM。示例只离线读取目录。服务商账号权限与数据位置需另行判断，适配器支持某个模型不代表当前账号已获准使用。

```js
import { listExtractionModels } from '@devcodex/extraction-runtime';
for (const entry of listExtractionModels()) {
  console.log(entry.provider, entry.model, entry.inputKinds);
}
```
