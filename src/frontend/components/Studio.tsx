import { Band, Glyph, Releases, profile, social } from './Journal.js'
import type { ReactNode } from 'react'
import type { CatalogItem } from '../../types/site.js'
import { selected, caption, opening } from '../features/studio.js'
import { factLabel } from '../features/labels.js'

const sizes = { desk:[833,475],tools:[735,368],books:[769,418],drawing:[829,500],watch:[472,494],window:[830,524] } as const
export function Art({name}:{name:keyof typeof sizes}) {
  const [w,h]=sizes[name]
  const base='/assets/studio/'+name
  return <picture className={'art '+name} aria-hidden="true">
    <source media="(max-width: 480px) and (max-resolution: 1.5dppx)" srcSet={base+'-sm.webp'}/>
    <img src={base+'.webp'} alt="" width={w} height={h} fetchPriority={name==='desk'?'high':'auto'} />
  </picture>
}
export function ProjectIcon({id}:{id?:string}) {
  if(id==='devcodex') return <Glyph name="code"/>
  return id && opening.includes(id) ? <img className="project-icon" alt="" src={'/assets/studio/'+id+'.webp'} /> :
    <svg width="30" height="30" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round"><path d="M3 6.8 12 2l9 4.8v10.4L12 22l-9-4.8zM3 6.8l9 5 9-5M12 11.8V22M8 4l9 5"/></svg>
}
export function Stripe({title,children,extra}:{title:string;children:ReactNode;extra?:ReactNode}) {
  return <section className="stripe"><div><h2>{title}</h2>{extra}</div><div>{children}</div></section>
}
export function Row({item,zh,home=false,fullDate=false}:{item:CatalogItem;zh:boolean;home?:boolean;fullDate?:boolean}) {
  const project=item.kind==='project'
  return <a className={'row '+(project?'project-row':home?'note-row':'article-row')} href={item.path}>
    {project ? <><ProjectIcon id={item.id}/><strong>{item.title}</strong>
      <span>{caption(item,zh,home)}{item.maturity && item.maturity!=='released' && <small> · {factLabel(item.maturity,zh)}</small>}</span></> :
      <><time dateTime={item.date}>{item.date?.slice(home||fullDate?0:5).replaceAll('-','.')}</time>
      <span>{home?item.title:<><strong>{item.title}</strong><small>{item.summary}</small></>}</span></>}
    <span className="arrow" aria-hidden="true">↗</span>
  </a>
}

export function Home({title,zh,projects,posts}:{title:string;zh:boolean;projects:CatalogItem[];posts:CatalogItem[]}) {
  const prefix=zh?'/zh':''
  const [start,end]=title.split('Rocky')
  return <>
    <section className="scene home">
      <div className="intro">
        <h1>{start}<span className="stroke">Rocky</span>{end}</h1>
        <p>{zh?'开源开发者，软件架构师。':'Open-source developer and software architect.'}<br/>
          {zh?'我致力于将成熟的工程实践转化为可复用的基础设施。':'I turn proven engineering practices into reusable infrastructure.'}</p>
        <a className="ink-link" href={prefix+'/about/'}>{zh?'关于我':'About me'} ↗</a>
      </div>
      <Art name="desk"/>
    </section>
    <div className="journal">
      <Band title={zh?'精选项目':'Selected work'} style="picks" extra={<a className="go" href={prefix+'/projects/'}>{zh?'全部项目':'All projects'} →</a>}>
        {selected(projects).map(item=><Row key={item.path} item={item} zh={zh} home/>)}
      </Band>
      {posts.length>0 && <Band title={zh?'最近文章':'Latest articles'} style="recent" extra={<a className="go" href={prefix+'/blog/'}>{zh?'全部文章':'All articles'} →</a>}>
        {posts.slice(0,5).map(item=><Row key={item.path} item={item} zh={zh} home/>)}
      </Band>}
      <Releases zh={zh} home/>
      <Band title={zh?'正在研究':'What I’m exploring'} style="research">
        <div className="ideas">
          <div>
            <h3>{zh?'AI 协作中的任务交接':'Handoffs in AI-assisted work'}</h3>
            <p>{zh?'换一个会话，怎样保留上一次执行的进度和证据？':'How can a new session pick up the work and verify what ran in the previous one?'}</p>
            <h3>{zh?'Node.js 应用的热重载':'Hot reload for Node.js'}</h3>
            <p>{zh?'改动一个文件时，怎样只重载受影响的模块？':'When a file changes, how can we reload only the modules it affects?'}</p>
          </div>
          <Art name="drawing"/>
        </div>
      </Band>
      <Band title={zh?'联系我':'Get in touch'} style="contact">
        <div className="touch"><span>{zh?'有项目想法，或在使用中遇到问题？欢迎来聊聊。':'Have an idea or a question about a project? Get in touch.'}</span>
          <a className="go" href={profile}>GitHub ↗</a><a className="go" href={social}>X ↗</a>
        </div>
      </Band>
    </div>
  </>
}
