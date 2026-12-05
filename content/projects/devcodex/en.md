An intent-driven engineering workflow layer for supported coding hosts.

## Use cases and boundaries

Use DevCodex when a project needs reusable context, task routing, scope confirmation and evidence that survives a session change. Its project Profile starts as a draft and must be grounded in the repository. The coding host still executes the actual tools.

## Getting started and compatibility

For a project-local CLI check, install the package in the project.

```sh
npm install devcodex@1.20.7
```

Version 1.20.7 requires Node.js 18.17+. Run these commands at the root of a project you are authorized to configure. Repository changes and releases require their own approval.

```sh
npx --no-install devcodex init
npx --no-install devcodex status
```

For host integration, use the user-level setup. `npm install -g devcodex@1.20.7` refreshes supported host adapters, while a regular project-local install skips that step. Run `devcodex init` and `devcodex status` at the project root, then check that the intended host has loaded the adapter. [v1.20.7 host setup](https://github.com/devcodex-labs/devcodex/blob/9117d5c7a11874128b40dd182da16b6979ad7bdf/README.md#5-分钟开始) · [Local and global install behavior](https://github.com/devcodex-labs/devcodex/blob/9117d5c7a11874128b40dd182da16b6979ad7bdf/scripts/lib/npm-lifecycle-adapter.js#L119-L139)
