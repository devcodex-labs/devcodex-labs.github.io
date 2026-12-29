import type { CatalogItem } from '../../types/site.js'
import { caption,groupProjects,knowkitResearch } from '../features/studio.js'
import { factLabel } from '../features/labels.js'
import { Band,arrow,organization } from './Journal.js'
import { ProjectIcon } from './Studio.js'

type Props = { items:CatalogItem[]; zh:boolean }
const highlights = [
  ["vextjs", "Build APIs and server-rendered pages with one routing model. Share business logic, validation and types across both.", "用同一套路由构建 API 和服务端渲染的页面，让两者共用业务逻辑、数据校验与类型定义。"],
  ["devcodex", "Give Codex, Claude Code and other coding tools a shared engineering process. Choose workflows and skills for the task and verify each acceptance criterion.", "让 Codex、Claude Code 等编码工具共用一套研发流程，按任务选择工作流和技能，逐项核对验收结果。"],
  ["monsqlize", "Keep native MongoDB queries and reuse connection management, transactions and caching across projects.", "保留 MongoDB 原生查询的写法，让连接管理、事务和缓存可以跨项目复用。"],
  ["intent-runtime", "Turn requests into goals, constraints, changes and open questions that applications can inspect before calling tools.", "将自然语言整理为目标、约束、变更与待确认的信息，让应用在调用工具前掌握完整的请求。"],
  ["codex-bridge", "Send an agreed task to Codex on a computer or server. Follow progress, resume the work and review the results in the same conversation.", "把对话中确认的任务交给指定电脑或服务器上的 Codex，在原对话中跟进进度、续接任务并核对结果。"],
] as const
export function ProjectHighlights({items,zh}:Props) {
  const docs = {
    vextjs: '/vextjs/'+(zh?'zh/':''),
    devcodex: organization+'/devcodex'+(zh?'/blob/main/README.zh-CN.md':'#readme'),
    monsqlize: '/monSQLize/',
    'intent-runtime': '/intent-runtime/'+(zh?'zh/':''),
    'codex-bridge': organization+'/codex-bridge#readme',
  }
  const flowkit = items.find(p=>p.id==='flowkit' && p.maturity==='in-development')
  const knowkit = items.find(p=>p.id==='knowkit' && p.maturity==='planned')
  const research = knowkitResearch[zh?'zh':'en']
  return <><section className="leading">
    <div className="headingline"><h2>{zh?'代表作品':'Selected work'}</h2>
      <a className="go" href="#catalog-start">{zh?'查看分类 ↓':'Browse categories ↓'}</a></div>
    <div className="triptych showcase">
      {highlights.map(([id,en,cn])=>{
        const item=items.find(p=>p.id===id && p.maturity==='released')
        return item && <div key={id}>
          <h3><ProjectIcon id={id}/><a href={item.path}>{item.title}</a></h3>
          <p>{zh?cn:en}</p>
          <div><a className="go" href={docs[id]}>{zh?'使用文档':'Documentation'} ↗</a>
            <a className="go" href={item.path}>{zh?'项目详情':'Project details'} →</a></div>
        </div>
      })}
    </div>
  </section>
    {(flowkit || knowkit) && <section className="leading" aria-labelledby="project-research">
      <h2 id="project-research">{zh?'当前重点研发':'Currently building'}</h2>
      <div className="triptych showcase">
        {flowkit && <div className="active-project">
          <h3><svg className="fork" viewBox="0 0 42 36" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
            <rect x="3" y="13" width="10" height="10" rx="2"/><rect x="28" y="3" width="10" height="10" rx="2"/>
            <rect x="28" y="23" width="10" height="10" rx="2"/><path d="M13 18H21V8H28M21 18V28H28"/>
          </svg><a href={flowkit.path}>{flowkit.title}</a><small>{zh?'V2 重构中':'V2 in redesign'}</small></h3>
          <p>{zh?'我正在探索怎样让人用自然语言描述工作方法，再让 AI 按照审查过的流程推进任务。':'I’m exploring how people can describe their work in plain language and have AI tools follow a reviewed workflow.'}</p>
          <div><a className="go" href={flowkit.path}>{zh?'查看研发方向 →':'Explore the redesign →'}</a></div>
        </div>}
        {knowkit && <div className="active-project">
          <h3><ProjectIcon id={knowkit.id}/><a href={knowkit.path}>{knowkit.title}</a><small>{research.stage}</small></h3>
          <p>{research.title}{zh?'。':'. '}{research.summary}</p>
          <div><a className="go" href={knowkit.path}>{zh?'了解 Knowkit →':'Explore Knowkit →'}</a></div>
        </div>}
      </div>
    </section>}
  </>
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
