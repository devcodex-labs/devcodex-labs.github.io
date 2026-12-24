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
        <p>{zh?'我开发 Node.js 框架、数据库工具和 AI 编程协作工具。':'I build Node.js frameworks, database tools and tools for coding with AI.'}<br/>{zh?null:" "}{zh?'这里记录我做过的项目和背后的技术取舍。':'Here I share my projects and the decisions behind them.'}</p>
        <a className="ink-link" href={prefix+'/about/'}>{zh?'关于我':'About me'} ↗</a>
      </div>
      <Art name="desk"/>
    </section>
    <Stripe title={zh?'精选项目':'Selected work'} extra={<a className="ink-link" href={prefix+'/projects/'}>{zh?'全部项目':'All projects'} →</a>}>
      {selected(projects).map(item=><Row key={item.path} item={item} zh={zh} home/>)}
    </Stripe>
    {posts.length>0 && <Stripe title={zh?'最近文章':'Latest articles'}>
      {posts.slice(0,2).map(item=><Row key={item.path} item={item} zh={zh} home/>)}
      <a className="ink-link all-posts" href={prefix+'/blog/'}>{zh?'全部文章':'All articles'} →</a>
    </Stripe>}
  </>
}
