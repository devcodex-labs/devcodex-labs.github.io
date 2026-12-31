import type { ReactNode } from 'react'

export const organization='https://github.com/devcodex-labs'
export const profile='https://github.com/rockyshi1993'
export const social='https://x.com/rockyshi_93'
export const arrow=<span className="out" aria-hidden="true">↗</span>
export function Band({title,extra,children,style='',id}:{
  title:string; extra?:ReactNode; children:ReactNode; style?:string; id?:string
}) {
  return <section className={'band '+style} id={id}>
    <div className="left"><h2>{title}</h2>{extra}</div>
    <div className="right">{children}</div>
  </section>
}
export function Glyph({name}:{name:'git'|'x'|'rss'|'up'|'code'}) {
  const paths = {
    git:'M9 21.3v-3.5c0-1 .3-1.5.7-1.9-3.6-.4-6-1.7-6-6a5 5 0 0 1 1.4-3.5c-.5-1.3-.5-2.6.1-4 1.9.1 3.2 1 4 1.5a13 13 0 0 1 5.6 0c1.1-.8 2.6-1.4 4-1.5.6 1.5.6 2.8.1 4a5 5 0 0 1 1.4 3.5c0 4.3-2.3 5.6-6 6 .6.6.8 1.3.8 2.2v3.2M9 19c-4 1.3-4.8-2.6-6.6-2.8',
    rss:'M4 4a16 16 0 0 1 16 16M4 10a10 10 0 0 1 10 10M5 18a1 1 0 1 0 1 1Z',
    x:'M3 3h5.5L21 21h-5.5zM20.5 3 14 10.3M3 21l7.1-8.1',
    up:'M12 21V3M5 10l7-7 7 7',
    code:'M7 6 1.5 12 7 18 M17 6 22.5 12 17 18 M14 3 10 21',
  }
  const size=name==='code'?36:18
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

const footerGroups=[
  ['Apps & data','应用与数据',['VextJS','monSQLize','schema-dsl','cacheHub','route-core']],
  ['Components','工程组件',['permission-core','flex-rate-limit','Nacos','OpenTelemetry','response-cache-kit']],
  ['AI & workflows','AI 与工作流',['FlowKit','DevCodex','Codex Bridge','Intent Runtime','Capability Graph']]
] as const
export function SiteFooter({zh}:{zh:boolean}){
  const prefix=zh?'/zh':''
  return <footer className="journal">
    <div className="end">
      <nav className="columns" aria-label={zh?'页脚':'Footer'}>
        <div className="identity">
          <a className="brand" href={prefix+'/'}><img src="/assets/studio/mark.webp" alt="" width="57" height="56"/>DevCodex Labs</a>
          <p>{zh?'我是 Rocky，开源开发者、软件架构师。':'I’m Rocky, an open-source developer and software architect.'}<br/>{zh?'把成熟的工程实践转化为可复用的基础设施。':'I turn proven engineering practices into reusable infrastructure.'}</p>
          <img className="mug" src="/assets/studio/coffee.webp" loading="lazy" alt="" width="590" height="227"/>
        </div>
        {footerGroups.map(([en,cn,names])=><div key={en}>
          <h4>{zh?cn:en}</h4>
          {names.map(name=><a key={name} href={prefix+'/projects/'+name.toLowerCase().replaceAll(' ','-')+'/'}>{name}</a>)}
        </div>)}
        <div>
          <h4>{zh?'探索':'Explore'}</h4>
          <a href={prefix+'/projects/'}>{zh?'全部项目':'All projects'}</a>
          <a href={prefix+'/blog/'}>{zh?'技术文章':'Articles'}</a>
          <a href={prefix+'/ecosystem/'}>{zh?'技术生态':'Ecosystem'}</a>
          <a href={prefix+'/about/'}>{zh?'关于我':'About me'}</a>
          <a href={prefix+'/docs/'}>{zh?'项目文档':'Docs'}</a>
          <a href={organization}>GitHub ↗</a>
        </div>
      </nav>
      <div className="copyright">
        <span>© 2026 DevCodex Labs <b>·</b> Built with <a href={'/vextjs/'+(zh?'zh/':'')}>VextJS</a></span>
        <div><a href={profile}><Glyph name="git"/> GitHub</a><a href={social}><Glyph name="x"/> X</a><a href={prefix+'/rss.xml'}><Glyph name="rss"/> RSS</a></div>
        <a href="#top">{zh?'回到顶部':'Back to top'} <Glyph name="up"/></a>
      </div>
    </div>
  </footer>
}

// Curated release highlights. Dates follow Asia/Shanghai. Each link pins the release notes.
const releases=[
  ['2026-12-31','vextjs','VextJS','v2.6.2','Improve example selection and response inspection in Vext Docs','改进 Vext Docs 的示例选择与响应查看'],
  ['2026-12-31','codex-bridge','Codex Bridge','v1.3.0','Show read-only status for opted-in Linux browser takeover','提供可选的 Linux 浏览器接管状态查询'],
  ['2026-12-23','opentelemetry','OpenTelemetry','v2.2.0','Simplify telemetry setup and export for VextJS','简化 VextJS 的遥测配置与数据导出']
] as const

export function Releases({zh,home=false}:{zh:boolean;home?:boolean}){
  return <Band title={zh?'最近发布':'Recent releases'} style="log" id="releases"
    extra={<a className="go" href={home?(zh?'/zh':'')+'/projects/#releases':organization+'/vextjs/releases'}>{home?(zh?'发布记录 →':'Release notes →'):(zh?'VextJS 历史版本 ↗':'VextJS releases ↗')}</a>}>
    {releases.map(([date,repo,name,version,en,cn])=><a key={repo+version} className="line update" href={organization+'/'+repo+'/releases/tag/'+version}>
      <time dateTime={date}>{date.replaceAll('-','.')}</time>
      <strong>{name} <em>{version}</em></strong><span>{zh?cn:en}</span>{arrow}
    </a>)}
  </Band>
}
