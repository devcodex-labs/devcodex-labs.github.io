为受支持的编码宿主提供意图驱动的工程流程层。

## 用途与设计边界

适合需要复用项目上下文、进行任务分流、确认范围并跨会话保留证据的项目。项目 Profile 从草稿开始，需结合仓库证据补齐。实际工具调用仍在编码宿主内执行。

## 上手与兼容性

先在项目中安装正式包，用于本地 CLI 检查。

```sh
npm install devcodex@1.20.7
```

1.20.7 要求 Node.js 18.17+。请在获准配置的项目根目录运行。仓库改动与发布各自需要相应授权。

```sh
npx --no-install devcodex init
npx --no-install devcodex status
```

接入编码宿主时走用户级安装。`npm install -g devcodex@1.20.7` 会刷新受支持的宿主适配器，普通项目内安装会跳过此步骤。回到项目根目录运行 `devcodex init` 和 `devcodex status`，再确认目标宿主实际加载了适配器。 [v1.20.7 宿主安装说明](https://github.com/devcodex-labs/devcodex/blob/9117d5c7a11874128b40dd182da16b6979ad7bdf/README.md#5-分钟开始) · [项目内和全局安装的处理逻辑](https://github.com/devcodex-labs/devcodex/blob/9117d5c7a11874128b40dd182da16b6979ad7bdf/scripts/lib/npm-lifecycle-adapter.js#L119-L139)
