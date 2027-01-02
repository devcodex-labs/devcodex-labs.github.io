---
id: "wikidata-query-budget"
slug: "wikidata-query-budget"
lang: "zh-CN"
title: "总超时固定时，行政区划查询该先做哪些工作？"
summary: "以 World Regions 1.0.5 为例，拆解候选发现、范围覆盖与数据补全，并用公开测试检查省下的工作是否影响结果。"
status: "published"
publishedAt: "2027-01-02"
author: "devcodex-labs"
category: "application-data"
tags: ["data", "validation"]
projects: ["world-regions"]
featured: false
translationOf: {"id":"wikidata-query-budget","lang":"en"}
---

一个地址表单只显示五个城市。用户打开下拉框，可能还没等第一屏出现就改了搜索词。后台如果先把全国候选的名称、类别、父级和别名都补齐，再切出这五条，首次响应就承担了翻完整个列表的成本。反过来，拿到五个名称就返回也有问题。同名城市可能在别的国家，看似可选的记录也可能缺少证实归属的路径。

World Regions 1.0.5 提供了一个可以对照源码和测试的案例。一次查询要回答三个问题。还需要发现哪些候选？哪些候选有足够的资料出现在本页？目前对整个范围知道多少？把三个问题压成一个“缓存命中”或一个“请求成功”，省下的网络访问很容易变成难以察觉的错误空结果。

## 缓存里有最新的几条，仍可能漏掉下一个匹配

按名称搜索时，库先检查本地是否有适用的范围，例如某国某个行政层级的选项集合。记录更新时间描述的是手上这批资料的时间。范围完整性还要检查枚举是否完成、范围是否失效，以及范围里的候选是否还有未加载的别名。譬如一个候选存有正式名称和行政角色，却还缺别名。用户输入别名时，即便该候选刚写入缓存，直接在本地返回空列表也无法说明没有匹配。

在线搜索遇到未覆盖的范围时，首屏可以向 Wikidata 发现候选，再和本地匹配合并。发现接口给出一组 ID，只覆盖这次上游搜索的候选。库会按实体状态决定补什么：新鲜的规范实体可以复用，缺少实体、实体过期或者本地遇到重定向旧 ID 时需要重新取实体，只有别名未齐时可以发 `info|aliases`。后面仍要检查名称、角色和范围；对于需要证明归属的候选，还要核验行政路径。普通搜索可以把证据不足的项留为不可选；选项列表则要求通过成员资格检查。离线时可以使用已有资料，调用方应保留范围不足的提示。

公开夹具把这几种情形放在同一次查询里：一个可复用候选，一个别名不完整的候选，另有过期、重定向和缺失的 ID。两次并发的相同搜索只观察到一次候选搜索、一次实体补全调用和一次别名请求。补全的 ID 必须正好是后三类，可复用记录的写入票据也保持原样。再搜一次时只重取仍以旧 ID 出现的候选。这个断言能发现两种回归：把所有缓存记录一律重载，或误把缺别名的候选当成可直接过滤的完整记录。[搜索实现与范围检查](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/regions.cjs#L745-L823) · [公开查询夹具](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L11-L51)

**图 1 · 搜索首屏先检查范围，再按候选决定补什么。** 本地范围完整、未失效且别名齐备时可以从本地回答。在线且范围不足时，走候选发现和按需补全。新得到的候选也要核验归属。

~~~mermaid
flowchart TD
  accTitle: 搜索首屏的范围检查和按需补全
  accDescr: 若范围有效、完整且别名齐备，查询本地范围。否则在线首屏发现候选，复用已知实体或补齐欠缺的数据，再核验归属。
  A["Scope and aliases"] -->|Complete| B["Local matches"]
  A -->|Incomplete, online| C["Discover IDs"]
  C --> D["Reuse or hydrate"]
  D --> E["Check membership"]
  B --> E
  E --> F["Page and coverage"]
~~~

## 一小页只补足够的实体，续页保留一致性检查

按 ID 排序的全国列表可以先取一个小前缀。1.0.5 在首次加载、无需强制刷新、没有父级范围、页面少于二十条等条件满足时，候选批次上限取 `max(limit × 2, 16)`。请求还会多看一个候选，判断是否可能继续，但只补当前批次。页面不足时，代码有界地继续取候选，因为上游发现的 ID 经过角色和归属过滤后会减少。源码夹具用五条和二十条两种页长分别收集同一范围：窄页首先发现并补全十六项，最终两种页长得到的有序 ID 序列相同、没有重复。

这个做法依赖顺序可以稳定扩展。ID 有序时，前缀后的候选不会插进已显示的排序位置，前提是上游继续给出一致的前缀。下一次发现会回读已观察过的 ID 和修订号，并比对前缀；候选补全时若发现修订变化或重定向，也可能返回 `CURSOR_INVALID`。客户端应重开列表。代价是深页会重复读取前缀，而且遇到编辑更容易使游标失效。改按显示名称排序时，未读取的名称可能排到前面。1.0.5 在相应条件下停止续页并标记 `SCOPE_TOO_BROAD`，因此界面不能用“没有下一页”推断范围已穷尽。应读 `meta.coverage` 和 `meta.reason`，区分本批次结束、没有适用层级、证据不足和已核验范围内没有匹配。[分页规则](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/regions.cjs#L648-L714) · [前缀与修订校验](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/wikidata.cjs#L679-L725) · [分页断言](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L112-L140)

范围发现本身也能缩小工作。对嵌套行政区，查询从指定祖先发现候选；城市国家使用限定国家的候选查询。候选范围和实际可选归属仍分开核验。这样可以让上游先回答“哪些实体值得检查”，避免把跨层级关系检查和所有输出字段都塞给同一轮查询。若范围触碰截断边界，代码仍保留范围不全的状态。

## 为补全保留时间，才能尝试轻量投影

候选 ID 已足够时，列表补全先尝试 SPARQL 投影，只取一部分字段。投影可能超时，也可能返回了 HTTP 成功却少字段。源码会检查字段数，并留意候选修订或已有别名与投影之间的关系。未解决的 ID 交给 Wikidata 实体 API 读取。如果外层期限已经到达，代码不会再发起回退请求。否则，投影每批最多使用剩余时间的一半，另有 3.6 秒上限。半数限制按每批开始时剩余时间计算，多批执行后可用时间可能远少于最初预算的一半。

**图 2 · 投影之后，回退只能使用外层剩余时间。** 投影缺字段、局部失败或修订不匹配时，完整读取只处理未解决的 ID。外层已经超时时直接退出。

~~~mermaid
sequenceDiagram
  accTitle: 按同一外层期限完成投影和实体回退
  accDescr: 补全器给投影一个更短的子期限。投影未补齐的实体在外层期限有效时交给实体 API。外层超时则退出。
  participant H as Hydrator
  participant W as Wikidata
  H->>W: SPARQL subset
  W-->>H: Rows or failure
  Note over H: Check fields and revision
  alt Time left and gaps
    H->>W: Full entities for gaps
    W-->>H: Entity records
  else Outer deadline expired
    Note over H: Stop
  end
~~~

两个本地测试分别验证了这项策略的两端。投影夹具创建六百毫秒的父预算，替身返回一条有效投影和一条字段被截断的投影。测试要求投影最多看到三百毫秒，实体请求有更多剩余时间且只收到被截断的 ID。范围发现夹具则替换 `fetch` 和单调时钟：一万毫秒父预算下，嵌套范围和城市国家两种首轮查询都拿到七千毫秒，模拟经过六千九百毫秒后，补全仍看到三千一百毫秒。这些数字来自测试设置和时钟断言，不能当成 Wikidata 的服务器响应时间。固定提交在 Node 24.22.2 上重跑了公开测试，123 项通过。[投影和回退实现](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/src/wikidata.cjs#L504-L539) · [投影夹具](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L142-L164) · [模拟首轮范围发现](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/query-cost.test.cjs#L188-L219)

如果线上观测表明绝大多数投影都必须回退，直接读取实体值得比较。它省一次往返，但可能扩大传输并消耗本可复用的数据。扩大总超时也可能提高某些请求的完成率，代价是排队、过时的交互请求和更慢的故障反馈。在入口取消不再需要的请求，记录各阶段的剩余预算和回退原因，通常更容易判断应该调哪段。极广范围或离线且要求完整数据的产品，还需要显式预取与完整性校验。

## 用相同的起点比较，再检查答案

公开联网工作流分别在 Ubuntu 和 Windows 对比 npm 的 1.0.4 与固定提交。脚本为版本、轮次和用户场景建立独立 SQLite 路径，使用同样的初始化与查询步骤，交替执行版本顺序，并把首次打开、同实例热读、重开后的查询和离线读分别测量。例如两个版本的香港场景都先执行同样的沙田搜索，再校验 ISO 选择约束。若旧版沿用搜索已经写过的库，而新版从空库开始，记录的候选补全次数会把缓存历史和代码差异混在一起。即使双方数据库初始化一致，上游缓存、网络和调度也仍可能不同。

脚本记录调用次数、解码字节数、响应体是否读完，以及候选、范围和续页等结果约束。两平台的公开任务均成功。这个结果支持相应用例通过；脚本只比较双方成功用例的结果，基线允许记录失败。它无法给出生产延迟分位数、全球地理覆盖率或各平台相同的提速幅度。团队复用这种方法时，可以先固定一个有干扰项的公开案例，分别造出“新鲜但不全”和“投影成功但少字段”，再用等价缓存重复请求，并同时记录结果与成本。这样即使请求变少，也能查出省掉的是重复读取，还是用户原本需要的候选与证据。[联网比较脚本](https://github.com/devcodex-labs/world-regions/blob/20ab7e3ff5d40722558e4a0cdf99f356e05c5a35/test/live-performance.cjs) · [公开双平台运行](https://github.com/devcodex-labs/world-regions/actions/runs/53154679262)
