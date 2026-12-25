---
id: "json-array-update-contract"
slug: "json-array-update-contract"
lang: "zh-CN"
title: "迁移 JSON 数组更新时，先确定哪些元素会被改"
summary: "用同一份订单夹具对比 PostgreSQL JSONB 与 MongoDB 的元素匹配、更新范围和索引契约。"
status: "published"
publishedAt: "2026-12-25"
author: "devcodex-labs"
category: "application-data"
tags: ["data","validation"]
projects: ["monsqlize"]
featured: false
translationOf: {"id":"json-array-update-contract","lang":"en"}
---

假设一套订单服务需要把 SKU 为 A、状态为 open 的所有订单行标记为 held。旧系统用 MongoDB，新系统准备使用 PostgreSQL JSONB 保留文档结构。字段名相同，应用也有机会保留相同的接口，可迁移性真正取决于一个更窄的问题：同一订单里有两条 A 时改几条？一条 A 已完成、另一条 B 还开放时，订单是否应该进入更新？这两种情况很容易被只有一个数组元素的测试漏掉。

monSQLize 4.0.1 的公开仓库以 MongoDB 为生产运行时。下面用两种数据库的原生接口说明数据语义，应用也可以把相同夹具用于自己的一层存储适配器。明确约束为保留数组顺序，只改同时满足两个条件的元素，已有状态不符合时保持原样。这是教学对照，业务规则和夹具均为合成数据。

## 先把选中订单和选中元素写成两个问题

订单一有 `A/done`、`B/open`，订单二有两条 `A/open`、一条 `B/open`。MongoDB 用两个点路径写 `lines.sku = A` 与 `lines.state = open`，订单一也会匹配。两个条件分别在数组里找到了证据，证据可以来自不同元素。`$elemMatch` 要求同一个元素满足两项条件。即使外层已经用 `$elemMatch` 筛选了订单，仍须用 `arrayFilters` 说明选中的文档中究竟要改哪些元素。外层查询按整单决定资格，内层谓词决定修改点，两层都能独立写错。

**图 1 · 同样两个字段，绑定位置决定结果。** 概念图。订单一的两个条件分散，订单二的前两行分别符合两项条件。

~~~mermaid
flowchart TD
  accTitle: 同元素匹配反例
  accDescr: 订单一有 A 已完成和 B 开放，只在条件分开写时命中。订单二两条 A 开放，应更新两条。
  A["订单一"] --> B["A 已完成 + B 开放"]
  B --> C["分开匹配命中"]
  C --> D["同元素匹配跳过"]
  D ~~~ E["订单二"]
  E --> F["两条 A 开放"]
  F --> G["同元素匹配命中"]
  G --> H["更新两条"]
~~~

MongoDB 8.0 的最小更新针对已知订单标识。`$[line]` 把操作应用于所有满足过滤条件的元素。修改计数是文档数，不能用它给订单行计数。

~~~javascript
db.orders.updateOne(
  { _id: 2, lines: { $elemMatch: { sku: "A", state: "open" } } },
  { $set: { "lines.$[line].state": "held" } },
  { arrayFilters: [{ "line.sku": "A", "line.state": "open" }] }
);
~~~

在 PostgreSQL 中，`@>` 判断 JSONB 包含关系。把两个属性放进同一个数组对象，才能保留此处的绑定。包含关系也不表达数组顺序或重复次数。下面把数组展开，再用保留的序号聚合；`jsonb_set` 用来更新当前元素以及替换文档内的整段数组。示例假定表为 `orders(id, doc)`，候选行的 `lines` 为对象数组。

~~~sql
UPDATE orders
SET doc = jsonb_set(doc, '{lines}', (
  SELECT jsonb_agg(
    CASE WHEN line @> '{"sku":"A","state":"open"}'
         THEN jsonb_set(line, '{state}', '"held"')
         ELSE line END ORDER BY pos)
  FROM jsonb_array_elements(doc -> 'lines')
       WITH ORDINALITY AS x(line, pos)
))
WHERE id = 2
  AND doc @> '{"lines":[{"sku":"A","state":"open"}]}'
RETURNING doc;
~~~

可以先把目标固定为某个数组下标，然后调用 `jsonb_set`。这样的接口适合“第一个展示位”之类按位置定义的需求。对有独立业务身份的订单行，客户端读取下标后数组可能已被重排；提交时基于当前行重新计算，或用显式版本前置条件校验旧视图。另一个易忽略的区别是 `jsonb_set` 的 `create_if_missing` 只作用于最后一步：前面的路径必须存在。对空文档直接设定 `{lines,0,state}` 会保留空文档。应用要为缺失、空数组、SQL NULL、JSON null 与标量分别决定拒绝、迁移或跳过。示例中的查询条件筛去不含目标元素的文档，通用变更器仍要显式做结构判断。

## 索引服务于谓词，更新依然要处理文档

PostgreSQL GIN 可为常用包含查询提供索引路径；默认 `jsonb_ops` 支持的操作更广，`jsonb_path_ops` 支持包含及特定 JSONPath 操作，取舍要结合实际查询。对表达式 `doc -> 'lines'` 查询时，也可考虑把该表达式作为索引目标。MongoDB 多键索引为数组元素建索引，使用 `$elemMatch` 时优化器可按文档条件组合适用的索引边界。两边的索引只能帮助找到候选；筛选结果仍须通过实际更新谓词，JSONB 聚合也仍然要维持数组顺序。典型数据下的执行计划、维护成本和更新放大都需要各自测量，不能由操作符长得相似或某个样例的耗时推出。

2026 年 12 月 25 日用 PostgreSQL 19.0 引擎的 PGlite 0.6.4 与本机 MongoDB 8.0.16 跑了同一语义夹具。MongoDB 的分散条件选中两份订单，同元素条件只选中订单二，更新报告修改一份文档。两端实际得到的第二份订单状态都是 `held, held, open`，并在 PostgreSQL 验证了缺少父路径的空文档不变。运行覆盖的是这些小样例的语义，没有验证并发写冲突、索引选择或延迟。生产迁移应在旧新两端保存实际更新前后的完整数组，并为上一段列出的形状分别加夹具。

**图 2 · 两个存储都分两步作决定。** 概念图。文档资格过滤决定候选范围，元素更新仍要表达同一个业务谓词。

~~~mermaid
flowchart TD
  accTitle: 从筛选订单到改写同一元素
  accDescr: PostgreSQL 用包含查询选择文档，再按原序变换元素。MongoDB 用同元素查询选择文档，再按数组过滤条件更新元素。
  A["订单过滤"] --> B["JSONB 包含"]
  A --> C["MongoDB 同元素查询"]
  B --> D["按原序聚合变换后的数组"]
  C --> E["按数组过滤条件更新"]
  D --> F["逐元素比较最终结果"]
  E --> F
~~~

### 把重跑、并发和不存在的目标留进契约测试

给原夹具加一个独立且稳定的 `lineId`，然后用它比对每个元素的前后状态，这能把“只改符合条件的两条”写成完整的断言。还可以让一份订单同时包含相同 SKU、不同状态的四行，确认改写后的所有不相关字段和原始顺序都保留。把输入替换成完全不存在的订单行时，API 应先决定是报告“记录不存在”、返回无改动，还是允许新增；这三个业务含义不应由某种底层运算符的默认 upsert 行为替你选择。两端都用同一个 `open` 前置条件再次执行教学更新，则第一次改过的元素自然不再满足条件。要验证 API 层的重跑，也要核对返回语义是否稳定，不能只看有无额外写入。

并发验收可以让两个请求分别保留同一条 `open` 行，开始时都拿到相同业务视图。若 API 承诺只允许一次状态转换，断言实际持有者、后续请求的响应以及数据库里的最终状态一致；若允许一个请求修改 A、另一个请求同时修改 B，再测两项结果都保留下来。服务已经依赖版本检查时，把版本冲突故意打出来。按下标从客户端传入更新路径时，加一条“写入前交换两行位置”的测试。这样会逼出迁移中真正要保留的行为，而不是把底层受影响文档数当成统一语义。

当一个元素频繁独立更新、需要自己的唯一键或跨单查询时，把订单行拆成关系表也是值得比较的方案。好处是约束和更新对象都直接落在一行上，代价是读模型要连接或聚合，原本整份文档的边界也要重设。若依然选择内嵌，先写一句能判真假的规则，例如“所有符合两个条件的同一元素都被改，其他元素和顺序保持不变”，再为两个引擎分别实现。真正可移植的是这组断言。

- [PostgreSQL 19 JSON 函数与操作符](https://www.postgresql.org/docs/19/functions-json.html)
- [PostgreSQL 19 JSONB 包含与索引](https://www.postgresql.org/docs/19/datatype-json.html)
- [MongoDB 8.0 同元素匹配](https://www.mongodb.com/docs/v8.0/reference/operator/query/elemmatch/)
- [MongoDB 8.0 数组过滤更新](https://www.mongodb.com/docs/v8.0/reference/operator/update/positional-filtered/)
- [MongoDB 8.0 多键索引边界](https://www.mongodb.com/docs/v8.0/core/indexes/index-types/index-multikey/multikey-index-bounds/)
- [monSQLize 4.0.1 公开说明](https://github.com/devcodex-labs/monSQLize/blob/4107c5347b093c1943d34af0b77aad70a5f3aece/README.md)
