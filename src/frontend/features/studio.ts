import type { CatalogItem } from '../../types/site.js'

export const picks = ['vextjs','codex-bridge','monsqlize']
export const opening = [...picks,'schema-dsl','capability-graph','intent-runtime']
export const projectLabels = [
  ['application-data','Frameworks & data','应用框架与数据'],
  ['ai-engineering','AI coding & collaboration','AI 编程与协作'],
  ['agent-infrastructure','Agent infrastructure','Agent 基础设施'],
  ['tools-integrations','Engineering tools','工程基础组件']
] as const
export const topics = [['node','Node.js','Node.js'],['database','Databases','数据库'],['ai','AI tools','AI 工具']] as const

export function preferred(items:CatalogItem[],ids=opening) {
  const map = new Map(items.map(item=>[item.id,item]))
  return [...ids.flatMap(id=>map.get(id)??[]), ...items.filter(item=>!ids.includes(item.id??''))]
}
export function selected(items:CatalogItem[]) {
  return preferred(items.filter(item=>item.maturity==='released' && picks.includes(item.id??'')),picks)
}
const short:Record<string,[string,string]> = {
  vextjs:['Full-stack Node.js framework','Node.js 全栈框架'],
  'codex-bridge':['Connect ChatGPT to local Codex','连接 ChatGPT 与本机 Codex'],
  monsqlize:['MongoDB data access tools','MongoDB 数据访问工具']
}
const descriptions:Record<string,[string,string]> = {
  vextjs:['Build APIs and server-rendered React pages in Node.js','用 Node.js 开发 API 和服务端 React 页面'],
  'codex-bridge':['Work with Codex on your computer from ChatGPT','让 ChatGPT 与电脑上的 Codex 协作'],
  monsqlize:['Manage MongoDB queries, transactions and caching','管理 MongoDB 查询、事务和缓存'],
  'schema-dsl':['Define reusable field validation rules','定义可复用的字段校验规则'],
  'capability-graph':['Discover capabilities and their dependencies','查找能力并解析依赖'],
  'intent-runtime':['Turn natural language into structured intent','将自然语言请求转为结构化意图']
}
export function caption(item:CatalogItem,zh:boolean,home:boolean) {
  return (home?short:descriptions)[item.id??'']?.[zh?1:0] ?? item.summary
}
