import type { CatalogItem } from '../../types/site.js'

export const picks = ["vextjs", "devcodex", "monsqlize", "intent-runtime", "codex-bridge"]
export const opening = [...picks, 'schema-dsl', 'capability-graph']
export const topics = [['node','Node.js','Node.js'],['database','Databases','数据库'],['ai','AI tools','AI 工具']] as const

export const knowkitResearch = {
  en: {
    title: 'Unified knowledge management and retrieval runtime',
    stage: 'Planning · 0.0.1 docs package',
    summary: 'Plans include vector, keyword and full-text, graph relationship, and hybrid retrieval, with support for GraphRAG.',
  },
  zh: {
    title: '统一知识管理与检索运行时',
    stage: '规划阶段 · 0.0.1 文档包',
    summary: '规划融合向量检索、关键词与全文检索、图关系检索及混合检索，并支持 GraphRAG。',
  },
}

export function preferred(items:CatalogItem[],ids=opening) {
  const map = new Map(items.map(item=>[item.id,item]))
  return [...ids.flatMap(id=>map.get(id)??[]), ...items.filter(item=>!ids.includes(item.id??''))]
}
export function selected(items:CatalogItem[]) {
  return preferred(items.filter(item=>item.maturity==='released' && picks.includes(item.id??'')),picks)
}
export const sections = [
  { key: 'frameworks', title: ["Web frameworks & runtime", "Web 框架与运行时"], subtitle: ["Applications, routing and real-time communication", "应用、路由与实时通信"],
    ids: ["vextjs", "route-core", "ssekify", "commflow"] },
  { key: 'data', title: ["Data infrastructure", "数据基础设施"], subtitle: ["Validation, storage and caching", "数据校验、存储与缓存"],
    ids: ["monsqlize", "schema-dsl", "cachehub", "response-cache-kit", "queuebit", "world-regions"] },
  { key: 'components', title: ["Engineering components", "工程基础组件"], subtitle: ["Access control, rate limits and operations", "访问控制、限流与服务治理"],
    ids: ["permission-core", "flex-rate-limit", "nacos", "opentelemetry", "payplex"] },
  { key: 'ai', title: ["AI engineering", "AI 软件工程"], subtitle: ["Development, handoffs and verification", "研发流程、任务交接与验证"],
    ids: ["devcodex", "codex-bridge", "task-lifecycle", "experience-to-skill"] },
  { key: 'agents', title: ["Agent infrastructure", "Agent 基础设施"], subtitle: ["Intent, capabilities and context", "理解请求、发现能力与管理上下文"],
    ids: ["intent-runtime", "capability-graph", "extraction-runtime", "agent-runtime", "runtime-memory"] },
  { key: 'workflows', title: ["Workflows & retrieval", "工作流与知识检索"], subtitle: ["Orchestration and information retrieval", "流程编排、资料组织与检索"],
    ids: ["flowkit", "lorebit", "knowkit"] },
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
  'codex-bridge':["Connect ChatGPT to Codex on your devices", "连接 ChatGPT 与电脑或服务器上的 Codex"],
  'intent-runtime':["Goals, constraints and open questions", "解析意图、约束与待确认事项"],
  'devcodex':["Engineering workflows for AI coding tools", "跨编码工具的 AI 软件工程框架"],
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
  'codex-bridge':["Connect ChatGPT to Codex on your devices", "连接 ChatGPT 与电脑或服务器上的 Codex"],
  'devcodex':["Coordinate AI coding workflows, skills and verification", "为 AI 编程统一研发流程、技能选择和验收"],
  'task-lifecycle':['Track requests, changes and acceptance in Markdown','用 Markdown 管理需求、变更和验收'],
  'capability-graph':["Discover declared capabilities, check applicability and resolve dependencies", "发现已声明的能力，核对适用条件与依赖"],
  'intent-runtime':["Goals, constraints and open questions", "解析意图、约束与待确认事项"],
  'extraction-runtime':['Extract structured data from documents and images','从文档和图像中提取结构化数据'],
  'agent-runtime':['Coordinate tasks, events and state recovery','协调任务执行、事件与状态恢复'],
  'runtime-memory':['Manage agent memory and context','管理智能体的记忆与上下文'],
  'flowkit':["General-purpose workflow orchestration for AI tools · V2 redesign", "面向 AI 工具的通用工作流编排 · V2 重构中"],
  'lorebit':['Organize ingestion and retrieval for knowledge workflows','组织从资料入库到知识检索的流程'],
  'knowkit':['Combine vector, keyword and graph search','统一向量、关键词与图谱检索']
}
export function caption(item:CatalogItem,zh:boolean,home:boolean) {
  return (home?short:descriptions)[item.id??'']?.[zh?1:0] ?? item.summary
}
