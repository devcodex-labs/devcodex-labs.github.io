返回数字路由目标、由宿主执行分发的路径匹配器。

## 用途与设计边界

适合希望把路径匹配与处理器执行分开的框架或适配器作者。注册方法和路径模式后，匹配返回 storeId、捕获的参数与路由模板。由宿主把 ID 映射到处理器并处理认证、响应渲染及错误。

## 上手与兼容性

正式包安装

```sh
npm install route-core@0.0.8
```

要求 Node.js 18+。包提供路由查找和可用方法查询，输入规范化遵循宿主框架自己的 URL 和 HTTP 规则。

```js
import { createRouter } from 'route-core';
const router = createRouter();
router.add('GET', '/reports/:id', 4);
console.log(router.find('GET', '/reports/17'));
// storeId: 4, params: { id: '17' }, routePath: '/reports/:id'
```
