用于本地设计支付渠道集成的小型 Provider 契约内核。

## 用途与设计边界

已发布包提供 Provider 注册、能力检查和契约辅助函数。它可在本地检查适配器的输入输出映射，为集成评估提供依据。仓库中的企业支付平台仍是后续方向。

## 上手与兼容性

正式包安装

```sh
npm install payplex@0.0.5
```

要求 Node.js 18+。0.0.5 仅提供契约内核，真实交易、支付签名、账户、清结算及 Vext 平台应用尚未交付。示例只检查导出接口。

```js
import { PayPlex, defineProvider } from 'payplex';
console.log(typeof PayPlex, typeof defineProvider);
```
