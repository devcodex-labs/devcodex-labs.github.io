import type { CatalogItem,SiteView } from '../../types/site.js'
import { Band,arrow,Glyph } from './Journal.js'
import { Art } from './Studio.js'

type Props = { zh:boolean; view:SiteView }
function Meta({post,zh,view}:Props & {post:CatalogItem}){
  const title=view.taxonomies.categories.find(c=>c.id===post.category)?.title[zh?'zh-CN':'en']
  return <div className="meta">
    {post.date && <time dateTime={post.date}>{post.date.replaceAll('-','.')}</time>}
    {title && <em>{title==='应用与数据基础设施'?'应用与数据':title}</em>}
    {post.minutes && <span>{zh?'约 '+post.minutes+' 分钟':post.minutes+' min read'}</span>}
  </div>
}
export function ArticleFocus({view,zh}:Props) {
  const post=view.catalog.find(item=>item.id==='ai-delivery')
  if (!post) return null
  return <Band title={zh?'精选文章':'Featured article'} style="story21">
    <div className="focus">
      <div>
        <Meta post={post} zh={zh} view={view}/>
        <h3><a href={post.path}>{post.title}</a></h3>
        <p>{zh?'换一个会话，怎么知道上一轮改了什么、测了什么？从一份可复查的交接记录开始，理清开发、复审和发布各自需要的证据。':'When a new session starts, how do you know what changed and what passed? Follow one handoff through implementation, review and publication.'}</p>
        <a className="go" href={post.path}>{zh?'阅读全文':'Read article'} →</a>
      </div>
      <Art name="watch"/>
    </div>
  </Band>
}
export function ArticleList({items,view,zh}:Props & {items:CatalogItem[]}){
  return <>{items.map(post=><article key={post.path} className="teaser">
    <a href={post.path}>
      <Meta post={post} view={view} zh={zh}/>
      <h3>{post.title}</h3>
      <p>{post.summary}</p>{arrow}
    </a>
  </article>)}</>
}
const highlights=[
  ['one-route','Routing','路由设计'],
  ['quota-and-invalidation','Caching','缓存策略'],
  ['intent-before-execution','Authorization','执行授权']
] as const
export function Series({view,zh}:Props){
  const prefix=zh?'/zh':''
  const id='system-boundaries'
  const posts=view.catalog.filter(item=>item.series===id)
  const name=view.taxonomies.series.find(row=>row.id===id)?.title[zh?'zh-CN':'en']
  return <>
    {posts.length>0 && <Band title={zh?'专题系列':'Article series'} style="topic"
      extra={<><p>{name}</p><a className="go" href={prefix+'/blog/series/'+id+'/'}>{zh?'全部 '+posts.length+' 篇':'All '+posts.length+' articles'} →</a></>}>
      {highlights.map(([key,en,cn])=>{
        const item=posts.find(p=>p.id===key)
        return item && <a className="line theme" key={key} href={item.path}><span>{zh?cn:en}</span><strong>{item.title}</strong>{arrow}</a>
      })}
    </Band>}
    <Band title={zh?'订阅更新':'Subscribe'} style="contact">
      <div className="touch">
        <span>{zh?'用你喜欢的 RSS 阅读器，订阅最新工程笔记。':'Follow new engineering notes in your favorite RSS reader.'}</span>
        <a className="go" href={prefix+'/rss.xml'}><Glyph name="rss"/> {zh?'订阅 RSS':'RSS feed'} ↗</a>
      </div>
    </Band>
  </>
}
