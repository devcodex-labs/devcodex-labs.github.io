---
id: "router-method-negotiation"
slug: "router-method-negotiation"
lang: "zh-CN"
title: "404 和 405 之间，路由适配器应该核对什么？"
summary: "通过 route-core 0.0.8 的方法桶和路径查询，厘清路径重叠、Allow 以及 HEAD 与 OPTIONS 的宿主策略。"
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["routing","validation"]
projects: ["route-core"]
featured: false
translationOf: {"id":"router-method-negotiation","lang":"en"}
---

一个报表 API 有 `GET /reports/latest` 和 `POST /reports/:id`。新工程师期待前一条静态路径拥有 `/reports/latest` 的全部访问方式，实际的路由器却可能把相同路径上的 POST 当作参数路由，其中 `id` 的值为 `latest`。之后一个不支持的 DELETE 请求需要返回什么，取决于服务对该有效资源开放哪些方法。把路由决策简单理解成“静态一定压过动态”，就会在更换 HTTP 适配器时改变接口语义。

这里用 route-core 0.0.8 分析一个最小问题：如何从候选 handler、路径可用方法和宿主策略得到稳定 HTTP 行为。它是一个与传输层无关的匹配库。用 `find(method, pathname)` 查出的目标是底层登记的 handler 索引和参数；真正写 HTTP 响应、选择中间件和决定自动方法的是宿主。对只接受几个显式方法的接口，这意味着可以把适配器做得很薄，同时也让团队看得见默认行为到底是谁实现的。

## 静态优先有方法范围

该版本先查当前 HTTP 方法的桶，同方法内按静态、模式段、普通参数、通配的顺序匹配。`ANY` 是具体方法未命中后才考虑的后备。示例里的 GET 同时有 `/reports/:id` 和 `/reports/latest`，所以静态胜出。POST 没有静态路由，落到参数路由。如果产品要保留 `latest` 这个关键字，路由表和业务标识的约束要将保留名写出来。文档里只说“静态优先”会遗漏跨方法的例子。反过来，适配器若先全局匹配路径再检查其方法，同样一张表会得到不同的 POST 结果。这是一项要在框架迁移时明确的兼容选择。

**图 1 · 匹配器结果进入宿主的 HTTP 决策。** 教学流程图。每一步只在前一步还没应答时继续，最终响应见下面的实测表。

~~~mermaid
flowchart TD
  accTitle: 教学宿主的方法协商顺序
  accDescr: 先按服务器支持的方法筛出 501。查具体方法再查 ANY。未命中时尝试 HEAD 后备，随后用路径和宿主策略选择 404、自动 OPTIONS 或 405。
  A["检查方法支持"] -->|"已实现"| B["具体方法，再查 ANY"]
  A -->|"未实现"| X["501"]
  B -->|"未匹配"| C["尝试自动 HEAD"]
  C -->|"仍未匹配"| D["查路径可用方法"]
  D -->|"无"| E["404"]
  D -->|"有"| F["自动 OPTIONS 或 405"]
  X ~~~ C
~~~

下面的教学例子使用公开的 0.0.8 API，省略了宿主 HTTP 逻辑。`allowed` 返回匹配路径的方法集合。对已有路径但方法不可用，RFC 9110 要求 405 响应带 `Allow`。宿主通常还会考虑已声明的自动方法或资源可见性，最终头部应与真实能用的方法相符。服务范围内压根不实现的方法另有 501 语义，路由查找失败本身只能说明本次匹配情形。

~~~javascript
import { createRouter } from 'route-core';

const router = createRouter();
router.add('GET', '/reports/:id', 0);
router.add('GET', '/reports/latest', 1);
router.add('POST', '/reports/:id', 2);

console.log(router.find('GET', '/reports/latest')?.storeId);
console.log(router.find('POST', '/reports/latest')?.storeId);
console.log(router.allowed('/reports/latest'));
~~~

## HEAD、OPTIONS 和 405 由同一份宿主策略说明

团队可能希望在未登记 HEAD 时代理到 GET 并按协议只发送头，也可能单独提供低成本的 HEAD。只要宿主提供自动 HEAD，方法协商和 `Allow` 就应考虑它；夹具要校对 GET 与 HEAD 的状态和共有响应头，避免独立处理器引入不一致。OPTIONS 在浏览器预检和一般能力查询中也可能走宿主逻辑。CORS 的允许方法由请求来源及应用策略决定，不能把通用 `Allow` 当作允许跨域的结果。`ANY` 路由需要确认哪些方法最终由它处理，以及 handler 的路径权限、内容格式和错误响应。用一个通配兜住所有失败虽然短小，却可能让用户把真实路由配置错误当成另一种业务响应。

若适配器还选择上游 URL 解析和尾斜线规则，查询处理器和计算可用方法必须依据同一个规范化路径。否则 GET 可能在标准化后命中，DELETE 沿原始路径却成为 404。路由参数的解释也应与上游保持契约，比如传给路由器的是 pathname 还是已经被框架重写的值。测试可以刻意给同一资源添加查询参数和尾斜线，核对宿主采用的设置。对这个问题，比起评估匹配器峰值吞吐，用真实 HTTP 请求核对响应状态、头、handler 选择及正文更能减少迁移风险。

### 把方法协商写进迁移矩阵

先由接口维护者定义期望，再让旧新实现各跑一遍。在虚构报表服务中，同方法的 GET 路由可以断言静态 handler；POST 对同一个字面路径的处理则要在“合法报表 ID”和“系统保留名”之间定论。对无效 DELETE，校对 `Allow` 的集合成员而非碰巧的排序；对未知资源的 GET，校对 404；对服务全局不实现的方法，另用一个虚构的方法名走一条宿主测试。然后测试启用与禁用自动 HEAD 的差异，用真实响应检查正文是否被抑制。最后关掉、再打开一条范围有限的 ANY 注册，确认该条仅在具体方法无匹配时生效。这个矩阵使错配能落到匹配库、宿主策略或具体 handler，而不是全部归咎于“新框架路由不对”。

API 策略也可以把部分资源是否存在隐藏在外部可见性里。这个决定属于宿主和业务契约。若 `allowed` 在另一个管道里独立求值，可能产生跟授权策略不一致的外部响应。因此应先明确这一步所使用的资源视图，再决定是否给出 405 与 `Allow`，对同一身份在同一资源上也应采用一致策略。测试时用公开的合成角色或身份上下文即可，重点是结果是否符合已声明的资源可见规则。

在封装层还可以避免两次 URL 解析。先用平台选定的解析器产出统一的 pathname，交给 `find` 和后续 `allowed`；需要记录排障数据时同时保留路由模板和请求方法。把请求参数或完整 URL 当成高基数监控标签通常不利于聚合，可改用 route template 划分失败原因。产生 405 时记录可用方法和实际方法，让错误集中在某一次迁移的新分支时能够被识别。

### 用环回 HTTP 把匹配结果与响应接起来

首轮在 Node.js 24.22.2 用 route-core 0.0.8 验证了上面三条路由。复审用同一张路由表增加 `ANY /status`，再用一个仅监听环回的 Node HTTP 教学宿主做了实测。宿主首先检查全局支持的方法。调用 `find` 时库先找具体方法，再回退到 ANY。仍未找到时，允许 HEAD 取 GET 的处理器并只写头。其余路径查询没有可用方法就返回 404。已知路径上的无显式处理器 OPTIONS 由宿主返回 204，其他方法来自 `Allow` 约束下的 405。教学例中 204 和 405 都使用同一份方法集合，包含宿主补上的 HEAD 与 OPTIONS。

表中仅列方法名的请求均使用 `/reports/latest`。

| 环回请求 | 观测到的应答 |
| --- | --- |
| `GET` | 200 · 静态处理器 1 |
| `POST` | 200 · 参数处理器 2 |
| `HEAD` | 200 · 处理器 1 · 正文字节数 0 |
| `OPTIONS` | 204 · `Allow: GET, HEAD, OPTIONS, POST` |
| `DELETE` | 405 · 同一 `Allow` 集合 |
| `GET /missing` | 404 |
| `PUT /status` | 200 · ANY 处理器 3 |
| `TRACE` | 501 · 教学宿主未实现该方法 |

本例中显式方法或 ANY 命中优先于自动分支。若业务要求通用 OPTIONS 或 HEAD 先于 ANY 处理，适配器应单独表达这个顺序，并用恰好有重叠配置的请求验收。上表只测该教学宿主和匹配库的接口组合。目标框架的中间件次序、自动方法预设及预检策略仍应单独核对。

- [route-core 0.0.8 公开文档与路径优先级](https://github.com/devcodex-labs/route-core/blob/7430650677a661ffc64bfd4e6f9cb97f62bfe2bc/README.md)
- [路由器匹配测试](https://github.com/devcodex-labs/route-core/blob/7430650677a661ffc64bfd4e6f9cb97f62bfe2bc/test/router.test.mjs)
- [RFC 9110 的 405、HEAD 与 OPTIONS](https://www.rfc-editor.org/rfc/rfc9110.html#name-405-method-not-allowed)
