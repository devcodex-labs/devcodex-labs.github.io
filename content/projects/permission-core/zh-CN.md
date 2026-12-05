以动作和资源为核心、按租户隔离的权限决策库。

## 用途与设计边界

适合需要从同一套角色分配推导 API、菜单和 Mongo 数据权限的应用。MonSQLize 连接负责保存角色、绑定与审计状态。评估时使用可信主体和已知租户，应用负责认证请求并明确其业务资源。

## 上手与兼容性

正式包安装

```sh
npm install permission-core@3.0.4 monsqlize@3.1.0
```

正式 npm 版本 3.0.4 的文档以 MonSQLize 3.1.0 为基线，核心要求 Node.js 18+。可选适配器声明 Vext 0.3.26，另有 Node.js 20.19+ 要求。默认分支版本号是 4.0.0，声明了不同的 peer 依赖。下例使用已有的 MonSQLize 连接。在租户 `acme` 中，如果 `u-1` 通过角色绑定取得对 `api:GET:/api/orders` 执行 `invoke` 的有效授权，检查返回 `true`。没有生效授权时返回 `false`。 [3.0.4 角色与绑定配置](https://github.com/devcodex-labs/permission-core/blob/94af7a88659657fecbce414fa158de582b1d5370/README.md#L20-L51)

```ts
import { PermissionCore } from 'permission-core';
// msq 是宿主已连接的 MonSQLize 3.1 实例。
const permissions = new PermissionCore({ monsqlize: msq });
await permissions.init();
const subject = permissions.forSubject({ userId: 'u-1', scope: { tenantId: 'acme' } });
console.log(await subject.can('invoke', 'api:GET:/api/orders'));
await permissions.close();
```
