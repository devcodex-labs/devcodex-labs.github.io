---
id: "transaction-drain-before-session-end"
slug: "transaction-drain-before-session-end"
lang: "zh-CN"
title: "事务回调失败后，为什么还不能释放 MongoDB 会话？"
summary: "从 monSQLize 4.0.2 的连接池和游标测试出发，区分排队取消、在途操作收尾与事务回滚。"
status: "published"
publishedAt: "2027-01-01"
author: "devcodex-labs"
category: "application-data"
tags: ["data", "review"]
projects: ["monsqlize"]
featured: false
translationOf: {"id":"transaction-drain-before-session-end","lang":"en"}
---

设想一次库存预留。业务回调拿到事务会话，交给驱动一次更新，驱动却还在等待从连接池取出连接。此时另一项校验报错，调用方已经收到了拒绝。若错误处理立刻结束会话，等待连接的更新又会怎样？它可能还没有向 MongoDB 发送任何命令，却已经进入驱动的执行路径。关闭代码必须知道这项操作何时真正结束，才能决定何时回滚。

这也解释了为什么一个失败的 `Promise.all` 不能决定会话的寿命。它遇到第一个拒绝就会拒绝，其他已经启动的任务仍会推进。下面是一个不访问数据库的教学例子。第一次输出时，另一项工作尚未完成。放开闸门后，它仍然会运行。

```js
const gate = Promise.withResolvers()
let finished = false
const work = gate.promise.then(() => { finished = true })
await Promise.all([work, Promise.reject(new Error('validation'))]).catch(() => {})
console.log(finished) // false
gate.resolve()
await work
console.log(finished) // true
```

monSQLize 4.0.2 把这段时间差作为会话生命周期的一部分，用连接池、驱动命令事件和独立读者把它测了出来。本文关注的是发起清理以后还要等什么。如果问题发生在提交已发送、回执丢失之后，可以衔接[关于提交重试的旧文](/zh/blog/retry-the-commit/)。

## 先区分还没交给驱动的工作

事务进入关闭阶段时，库先停止接收新的托管读写。对自己能控制的等待，例如还在应用计数队列里的请求，停止信号可以让它退出排队。这里既要观察请求被拒绝，也要确认队列后来恢复时没有补发迟到命令。只测前者，会漏掉调用方已经收到错误、底层任务却仍继续执行的路径。

一旦操作交给驱动，哪怕它仍在取连接，就需要纳入在途记录。4.0.2 在调用操作前增加计数，再在 `finally` 中减少计数，成功和拒绝都能解除等待。回滚先关掉入口，再等计数归零，然后关闭已登记的游标并调用驱动回滚。显式 `end()` 还会执行会话释放。若只在真正发出数据库命令时计数，就会把已经进入驱动、尚未获准使用连接的那段时间漏掉。

手工 `commit()` 的策略不同。工作尚在执行且工作期限仍有效时，它直接报告 `INVALID_OPERATION`，不会把这次过早提交挂起来等待。这样，调用方仍须明确等完所需的操作，核对返回值，再决定提交或放弃。自动包装的 `withTransaction()` 也依赖回调等待自己的工作。回调提前返回或把任务丢给后台时，包装器无法推断调用方希望将哪些业务操作算进本次事务。

**图 1 · 尚可回滚的活动事务怎样收尾。** 先关入口、撤掉可取消的排队，再等待驱动调用归零并回收已打开的游标，最后回滚。若发起的是结束会话，还会释放会话。

~~~mermaid
flowchart TD
  accTitle: 回滚和会话释放的生命周期
  accDescr: 停止接收新操作，撤销可取消的排队任务，等待驱动工作结束，关闭游标并回滚。只有结束会话的路径继续释放会话。
  A["abort() / end()"] --> S["Stop new work"]
  S --> Q["Cancel queue"]
  Q --> W["Drain driver"]
  W --> C["Close cursors"]
  C --> R["Rollback"]
  R -->|On end| E["Release session"]
~~~

## 在连接池里制造能区分两种实现的反例

公开夹具把连接池上限设为一个，用变更流的一次 `getMore` 占住连接。接着启动事务写入，等待驱动发出取连接事件。独立连接在这时看不到计数变化。此刻请求手工提交，应该得到“有操作正在进行”的错误。随后允许同一个测试里的占用请求结束，并让事务回滚。

真正区分两种实现的是驱动记录。夹具要求事务内的 `update` 出现在 `abortTransaction` 之前，并核对两条命令都带事务标志。用另一条连接重新读取，计数仍为零。只读最终数据会漏掉命令可能根本没发出这一种情况。只看命令顺序又证明不了写入没有留下。两组断言合在一起，才说明获得连接后发出的更新仍在原事务内，随后被回滚。

另一条夹具堵住应用自己的计数队列，放入普通计数和同步分页总数两个请求，再结束事务。它断言队列清空，放开原先占用的任务后也没有观察到计数相关的驱动命令。这与上一个用例形成可检验的区别：同样是“在等”，一项已经进入驱动，要等待；另一项尚未交给驱动，可以撤回。

**图 2 · 单连接池夹具中的关键顺序。** 这是测试的简化时序。第二条连接负责观察最后的值，不占用被测试的连接池。

~~~mermaid
sequenceDiagram
  accTitle: 单连接池夹具中的写入与回滚顺序
  accDescr: 一个 getMore 占用连接。写入在驱动中等待取连接。手工提交被拒绝，回滚等待。连接可用后先完成事务内更新，再发送回滚。
  participant T as Caller
  participant X as Tx and driver
  Note over X: Pool busy
  T->>X: update()
  Note over X: Wait for slot
  T->>X: commit()
  X-->>T: Busy error
  T->>X: abort()
  X->>X: Update settles
  X->>X: Rollback
~~~

## 暂停的游标也有寿命

一次流式读取可能已经取得第一条记录，消费者暂时没有再拉数据。这时没有进行中的 `next()`，却仍有一个活跃游标。4.0.2 分开登记这两件事。每次拉取计入在途操作，开始实际消费时注册游标关闭句柄。第一次都没读过的流保持惰性，库不会仅为了清理而把它打开。此后如果有人尝试在已经结束的托管事务里消费它，会被准入检查拒绝。

公开集成夹具分别打开一个普通读取流和一个聚合分页流，让两者都停在首批结果。测试记录服务端给出的两个游标 ID，然后分别走提交、回滚、结束会话三条路径。在每一条里，首个 `killCursors` 完成后，第二个才开始。两次都完成后才能看到事务结束命令。用替身会话的另一组测试让关闭句柄同步抛错或异步拒绝，剩余游标依旧被关闭，原有提交错误也能保留。这项取舍的代价是多个慢游标会串行增加收尾时间。流的生命周期已经超出短事务预算时，更适合缩小读取范围或另选能维持业务一致性要求的读取方式。

## 对错误和超时分别写验收

本轮在 Linux、Node.js 24.22.2 上，从 v4.0.2 标签对应提交构建并运行公开夹具。单节点 MongoDB 7.0.37 副本集上通过了 14 项事务集成测试。另有 22 项事务单测通过。驱动集成测试观察 MongoDB 命令和独立读取，游标关闭故障及未知提交结果则有确定性替身覆盖。后者模拟驱动持续返回未知提交标签，检查受影响的缓存失效、不报告回滚，以及不重跑业务回调。缓存失效只能避免继续复用可疑的旧值，无法告诉调用方写入是否提交。

应用自己的验收可以分别记录四个观测值：停止后新操作是否被挡住、排队任务是否发出命令、回滚是否排在在途工作之后、会话是否只释放一次。简单的事务优先顺序 `await`。MongoDB Node.js 驱动本身不支持同一事务里的并行操作。把 `allSettled` 加进清理可以等到调用方掌握的那些 Promise 收束，但无法阻止后续任务进入，也不知道驱动之外的队列和暂停游标。准入检查、在途记录和资源登记各自提供一种独立证据。

还有一种竞态发生在提交已经开始之后。此时既不能让关停代码抢先释放会话，也不能凭工作期限经过就认定提交失败。公开单测让替身的提交调用保持未完成，同时再调用提交、回滚和结束会话。原提交完成之前，测试只看到一次提交调用，看不到回滚或会话释放。放开提交后，事务进入已提交状态，释放只发生一次。这个夹具说明调用顺序可以被封装层约束。遇到无法判明提交结果的错误，调用方仍需要原请求的标识和查询结果的办法。监控中把较早的请求失败和较晚的会话结束记成两个时点，才能判断耗时花在查库、等待驱动，还是资源清理。

工作截止时间也不等于清理上限。4.0.2 的 `timeout` 管的是提交前的工作，提交开始便停用该计时器。阻塞的驱动调用、服务端提交限制和调用方等待多久各有自己的配置。真实部署还要测量连接池等待、事务耗时和收尾耗时，特别是网络慢、游标多或驱动工作已跨过请求截止时间的场景。这里的定向夹具验证执行次序，没有测量生产延迟或故障转移。

- [monSQLize v4.0.2 发布说明](https://github.com/devcodex-labs/monSQLize/releases/tag/v4.0.2)
- [固定版本事务指南](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/docs/en/transaction.md)
- [事务准入、收尾及提交实现](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/src/capabilities/transaction/index.ts)
- [托管流与游标实现](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/src/adapters/mongodb/queries/managed-cursor.ts)
- [连接池、计数队列和游标集成夹具](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/test/integration/transaction/transaction.test.ts)
- [替身会话与未知提交测试](https://github.com/devcodex-labs/monSQLize/blob/21c7f3c812c0b988c6a75a7bf5d9904397a0c9ff/test/unit/transaction/transaction.test.ts)
- [该提交的公开 CI](https://github.com/devcodex-labs/monSQLize/actions/runs/53101957319)
- [MongoDB Node.js 驱动事务指南](https://www.mongodb.com/docs/drivers/node/current/crud/transactions/)
