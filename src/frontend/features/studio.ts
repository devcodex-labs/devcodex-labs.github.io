import type { CatalogItem } from '../../types/site.js'

export const picks = ['vextjs','monsqlize','schema-dsl','codex-bridge','devcodex','capability-graph']
export const opening = [...picks,'intent-runtime']
export const topics = [['node','Node.js','Node.js'],['database','Databases','数据库'],['ai','AI tools','AI 工具']] as const

export function preferred(items:CatalogItem[],ids=opening) {
  const map = new Map(items.map(item=>[item.id,item]))
  return [...ids.flatMap(id=>map.get(id)??[]), ...items.filter(item=>!ids.includes(item.id??''))]
}
export function selected(items:CatalogItem[]) {
  return preferred(items.filter(item=>item.maturity==='released' && picks.includes(item.id??'')),picks)
}
export const sections = [
  { key: 'frameworks', title: ['Frameworks & runtime','应用框架与运行时'], subtitle: ['Build apps and handle requests','构建应用，处理请求与通信'],
    ids: ['vextjs','route-core','ssekify','commflow'] },
  { key: 'data', title: ['Data & storage','数据与存储基础设施'], subtitle: ['Validate, store and cache data','校验、读写与缓存数据'],
    ids: ['monsqlize','schema-dsl','cachehub','response-cache-kit','queuebit'] },
  { key: 'components', title: ['Engineering components','工程基础组件'], subtitle: ['Manage access, traffic and services','管理权限、流量与服务运行'],
    ids: ['permission-core','flex-rate-limit','nacos','opentelemetry','payplex'] },
  { key: 'ai', title: ['AI engineering','AI 软件工程'], subtitle: ['Bring AI into software delivery','让 AI 参与软件研发与交付'],
    ids: ['codex-bridge','devcodex','task-lifecycle'] },
  { key: 'agents', title: ['Agents & knowledge','Agent 与知识基础设施'], subtitle: ['Organize tools, tasks and knowledge','组织能力、执行任务与检索知识'],
    ids: ['capability-graph','intent-runtime','extraction-runtime','agent-runtime','runtime-memory','flowkit','lorebit','knowkit'] }
]

export function groupProjects(items:CatalogItem[]) {
  const byId=new Map(items.map(item=>[item.id,item]))
  const groups=sections.map(section=>({
    ...section, rows:section.ids.flatMap(id=>byId.get(id)??[])
  }))
  const known=new Set(sections.flatMap(group=>group.ids))
  const others=items.filter(item=>!known.has(item.id??''))
  if (others.length) groups.push({key:'other',title:['Other projects','其他项目'],subtitle:['',''],ids:[],rows:others})
  return groups.filter(group=>group.rows.length)
}
const short:Record<string,[string,string]> = {
  vextjs:['Full-stack Node.js framework','Node.js 全栈应用框架'],
  monsqlize:['Database access and runtime management','数据库访问与运行时管理'],
  'schema-dsl':['Data schemas and validation','数据结构定义与校验'],
  'codex-bridge':['Connect AI conversations to your local tools','连接 AI 对话与本地开发环境'],
  devcodex:['Intent-driven AI engineering workflows','意图驱动的 AI 软件工程工作流'],
  'capability-graph':['Capability discovery and dependency management','能力发现与依赖管理']
}
const descriptions:Record<string,[string,string]> = {
  'vextjs':['Build APIs and server-rendered pages with one route model','用同一套路由开发 API 和服务端渲染页面'],
  'route-core':['Match incoming requests to routes and parameters','为 Node.js 请求匹配路由和路径参数'],
  'ssekify':['Send live updates to browsers using SSE','通过 SSE 向浏览器推送实时事件'],
  'commflow':['Coordinate requests, event streams and sockets','统一管理请求、事件流与长连接'],
  'monsqlize':['Manage MongoDB queries, transactions and caching','管理 MongoDB 查询、事务与缓存'],
  'schema-dsl':['Reuse field definitions for data validation','用一份字段定义完成校验与复用'],
  'cachehub':['Coordinate multiple cache layers and storage backends','统一管理多层缓存和存储后端'],
  'response-cache-kit':['Control HTTP response caching and invalidation','控制 HTTP 响应缓存与失效策略'],
  'queuebit':['Persist batch progress in Redis and resume failed work','用 Redis 保存批处理进度，支持失败恢复'],
  'permission-core':['Manage roles, resource permissions and data scopes','管理角色、资源权限与数据访问范围'],
  'flex-rate-limit':['Apply rate limits across storage backends','按访问场景和存储后端配置限流规则'],
  'nacos':['Integrate configuration and service discovery','接入配置中心与服务发现'],
  'opentelemetry':['Collect and export service telemetry','采集和导出服务的遥测数据'],
  'payplex':['Prototype a common payment provider interface','支付渠道的统一接口原型'],
  'codex-bridge':['Connect ChatGPT to Codex running on your machine','连接 ChatGPT 和本机的 Codex 执行环境'],
  'devcodex':['Turn development intent into verifiable workflows','将开发意图转成可执行、可复核的工作流'],
  'task-lifecycle':['Track requests, changes and acceptance in Markdown','用 Markdown 管理需求、变更和验收'],
  'capability-graph':['Discover capabilities and resolve their dependencies','发现可用能力，解析能力之间的依赖'],
  'intent-runtime':['Convert natural language requests into structured intent','将自然语言请求转化为结构化意图'],
  'extraction-runtime':['Extract structured data from documents and images','从文档和图像中提取结构化数据'],
  'agent-runtime':['Coordinate tasks, events and state recovery','协调任务执行、事件与状态恢复'],
  'runtime-memory':['Manage agent memory and context','管理智能体的记忆与上下文'],
  'flowkit':['Design and orchestrate agent workflows','设计、编排和执行智能体工作流'],
  'lorebit':['Organize ingestion and retrieval for knowledge workflows','组织从资料入库到知识检索的流程'],
  'knowkit':['Combine vector, keyword and graph search','统一向量、关键词与图谱检索']
}
export function caption(item:CatalogItem,zh:boolean,home:boolean) {
  return (home?short:descriptions)[item.id??'']?.[zh?1:0] ?? item.summary
}
