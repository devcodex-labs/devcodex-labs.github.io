---
id: "ai-delivery"
slug: "ai-delivery"
lang: "zh-CN"
title: "从 AI 编程到可复核的工程交付"
summary: "固定候选身份，跨会话保留证据，并明确批准发生在哪一步。"
status: "published"
publishedAt: "2026-12-05"
author: "devcodex-labs"
category: "ai-engineering"
tags: ["review","validation"]
projects: ["devcodex","task-lifecycle"]
series: "system-boundaries"
seriesOrder: 2
featured: false
translationOf: {"id":"ai-delivery","lang":"en"}
---
## 改代码前明确什么算完成

用户可能要修复、解释、独立复审，或者要三者组合。不同意图对应的产物和权限不同。先记下预期结果、修改范围、必要验证，以及哪一步由维护者决定。切换会话后，接手的人可用同一条记录恢复任务，避免把原授权扩张到相邻环节。

DevCodex 的公开文档描述了跨编码宿主的意图驱动工作流。工作流读取项目上下文，选择适用流程和技能，验收后保存进度。代码仍由相应宿主执行，工作流提供交付约束。

## 给复审一个固定目标

复审需要知道候选、父提交和适用门槛。Git tree 固定精确文件，补丁摘要可核对提交的差异范围。将命令、退出状态和复核对象一起记录。后续若只改一处，可以沿用不受影响的证据，重新测受影响的路径。

除了构建成功，还要验证缺陷原先出现的顺序。例如，生成目录只在成功后替换时，应实际检查失败构建能否保留旧文件，预览会不会把旧文件误当最新结果，以及重试能否在校验完成后替换。一次成功构建无法证明这些性质。

## 保留下一步的权限边界

实施完成、候选验收与正式公开各有独立证据。交接中记清待执行动作及其授权边界。工作流可以自动完成本地验证并保存检查点，公开发布仍由维护者决定。

## 用另一会话可复核的命令固定审查目标

DevCodex 1.20.7 文档将 `devcodex status` 用作本机项目状态视图。Task Lifecycle v0.3.3 描述了预检、范围确认、验证及交接。验收暂存候选时，在专用复审副本中暂存待验内容后执行以下脚本。`git write-tree` 可能写入该副本的 Git 对象库。脚本直接计算 Git 差异原始字节的摘要。

```js
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const git = args => execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024 });
const head = git(['rev-parse', 'HEAD']).toString('utf8').trim();
const tree = git(['write-tree']).toString('utf8').trim();
const stagedDiff = git([
  'diff', '--cached', '--binary', '--no-color', '--no-ext-diff', '--no-textconv',
  '--no-renames', '--full-index', '--src-prefix=a/', '--dst-prefix=b/', head, '--',
]);
const stagedDiffSha256 = createHash('sha256').update(stagedDiff).digest('hex');
console.log(JSON.stringify({ head, tree, stagedDiffSha256 }, null, 2));
```

交接时记录 `head`、`tree` 和 `stagedDiffSha256`，同时保留 Git 版本与复审设置。下一会话用相同输入重算，逐一比对三个值后才可沿用通过记录。对于已提交的候选，也用 `git rev-parse <candidate>^` 和 `git rev-parse <candidate>^{tree}` 核对父提交与 tree。

`git diff --cached --check` 单独检查空白错误和冲突标记。同一 HEAD 上两种不同的单行暂存改动都可能通过这项检查，tree 和差异摘要仍各自不同。记录检查退出状态，并用文件清单定位已复审的构建产物。

用流程状态记录定位证据。分别记录本地提交、远端分支写入和发布的授权与结果。

## 来源

- [固定版本公开文档 9117d5c7a118](https://github.com/devcodex-labs/devcodex/blob/9117d5c7a11874128b40dd182da16b6979ad7bdf/README.md)
- [GitHub v1.20.7](https://github.com/devcodex-labs/devcodex/releases/tag/v1.20.7)
- [固定版本公开文档 cf87e79818a1](https://github.com/devcodex-labs/task-lifecycle/blob/cf87e79818a1f05c43c801c0cd5f19c2d38ec0e7/README.md)
- [GitHub v0.3.3](https://github.com/devcodex-labs/task-lifecycle/releases/tag/v0.3.3)
- [Git 差异选项](https://git-scm.com/docs/git-diff)
- [Git 暂存区 tree](https://git-scm.com/docs/git-write-tree)
