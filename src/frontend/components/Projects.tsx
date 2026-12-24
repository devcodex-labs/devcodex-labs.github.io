import type { CatalogItem } from '../../types/site.js'
import { caption,groupProjects } from '../features/studio.js'
import { factLabel } from '../features/labels.js'
import { Band,arrow,organization } from './Journal.js'
import { ProjectIcon } from './Studio.js'

type Props = { items:CatalogItem[]; zh:boolean }
const highlights=[
  ['vextjs','Build APIs and server-rendered pages with one route model. Share definitions across validation, docs and clients.','用同一套路由构建 API 和服务端渲染页面，让校验、文档和客户端共用一份定义。'],
  ['monsqlize','Keep native MongoDB queries while managing connections, transactions, caching and concurrency.','保留 MongoDB 原生查询语义，统一处理连接、事务、缓存与并发请求。'],
  ['codex-bridge','Plan in ChatGPT, run tasks with Codex on your machine and bring the results back for review.','在 ChatGPT 中讨论方案，由本机 Codex 执行并带回结果，方便继续复核。']
] as const
export function ProjectHighlights({items,zh}:Props){
  const docs={
    vextjs:['/vextjs/'+(zh?'zh/':''),zh?'快速开始':'Quick start'],
    monsqlize:['/monSQLize/',zh?'使用文档':'Documentation'],
    'codex-bridge':[organization+'/codex-bridge#readme',zh?'接入指南':'Setup guide']
  }
  return <section className="leading">
    <div className="headingline"><h2>{zh?'代表项目':'Selected work'}</h2><a className="go" href="#connections">{zh?'技术生态':'Ecosystem'} →</a></div>
    <div className="triptych">{highlights.map(([id,en,cn])=>{
      const item=items.find(p=>p.id===id && p.maturity==='released')
      if(!item) return null
      const [url,label]=docs[id]
      return <div key={id}>
        <h3><ProjectIcon id={id}/><a href={item.path}>{item.title}</a></h3>
        <p>{zh?cn:en}</p>
        <div><a className="go" href={url}>{label} ↗</a><a className="go" href={item.path}>{zh?'项目详情':'Project details'} →</a></div>
      </div>
    })}</div>
  </section>
}

export function ProjectGroups({items,zh}:Props) {
  return <>{groupProjects(items).map(({title,subtitle,rows})=>
    <Band key={title[0]} title={title[zh?1:0]!} extra={<p>{subtitle[zh?1:0]}</p>} style="group">
      {rows.map(p=><a className="line proj" href={p.path} key={p.path}>
        <strong>{p.title.replace(/ integration$/,'')}</strong>
        <span className="detail">{caption(p,zh,false)}</span>
        {p.maturity && p.maturity!=='released'?<span className="stage">{factLabel(p.maturity,zh)}</span>:<span/>}
        {arrow}
      </a>)}
    </Band>)}</>
}

// Subset of the direct dependencies in devcodex-labs/vextjs v2.2.2.
const branches=[
  ['route-core','Routing','请求路由'],['schema-dsl','Validation','参数校验'],
  ['monsqlize','Data access','数据访问'],['flex-rate-limit','Rate limiting','流量控制']
] as const
export function Connections({zh,items}:Props){
  const ecosystem=(zh?'/zh':'')+'/ecosystem/'
  return <Band id="connections" title={zh?'项目如何协作':'How they fit together'} style="mapsec"
    extra={<><p>{zh?'以 VextJS 的依赖为例':'Selected VextJS dependencies'}</p><a className="go" href={ecosystem}>{zh?'查看技术生态':'Explore the ecosystem'} →</a></>}>
    <div className="map21">
      <a className="center21" href={(zh?'/zh':'')+'/projects/vextjs/'}><ProjectIcon id="vextjs"/> VextJS</a>
      <svg className="wires" viewBox="0 0 920 110" preserveAspectRatio="none" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="1.55" fill="none" strokeLinecap="round">
          <path d="M461 2Q462 29 459 35M460 35Q212 30 117 36Q111 37 112 50L112 74 M460 35Q714 39 804 34Q810 36 808 55L808 74 M345 35L345 74 M576 35L576 74"/>
          <path d="M107 67l5 8 6-8M340 67l5 8 6-8M571 67l5 8 6-8M803 67l5 8 6-8"/>
        </g>
      </svg>
      <div className="branches">{branches.map(([id,en,cn])=>{
        const item=items.find(p=>p.id===id)
        return item&&<a key={id} href={item.path}><strong>{item.title}</strong><small>{zh?cn:en}</small></a>
      })}</div>
    </div>
  </Band>
}
