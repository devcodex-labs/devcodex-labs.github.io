import { ProjectOverview } from '../components/ProjectOverview.js'
import { SiteFooter } from '../components/Journal.js'
import { useState, type MouseEvent } from 'react'
import EcosystemAtlas, { ProjectRelations } from '../components/EcosystemAtlas.js'
import { factLabel } from '../features/labels.js'
import { searchContent } from '../features/search.js'
import ThemeControl from '../components/ThemeControl.js'
import ArticleBody from '../components/ArticleBody.js'
import AboutPortfolio from '../components/AboutPortfolio.js'
import Catalog from '../components/Catalog.js'
import RequestDemo from '../components/RequestDemo.js'
import WorkflowDemo from '../components/WorkflowDemo.js'
import { Art, Home, ProjectIcon, Row } from '../components/Studio.js'
import { ReadingProgress, ShareLink } from '../components/ReadingTools.js'
import type { CatalogItem, SitePage } from '../../types/site.js'

function focusAnchor(event: MouseEvent<HTMLAnchorElement>, id: string, updateLocation = false) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const target = document.getElementById(id)
  if (!target) return
  event.preventDefault()
  if (updateLocation) history.replaceState(history.state,'','#'+id)
  if (target.tabIndex < 0) target.tabIndex = -1
  target.focus()
}

function sourceLabel(url: string, zh: boolean) {
  const { hostname, pathname } = new URL(url)
  if (hostname === 'npmjs.com' || hostname === 'www.npmjs.com' || hostname === 'registry.npmjs.org') {
    return zh ? 'npm 发布记录' : 'npm release'
  }
  if (pathname.includes('/releases/')) return zh ? 'GitHub 发布记录' : 'GitHub release'
  if (/\/license(?:\.[^/]+)?$/i.test(pathname)) return zh ? '软件许可' : 'License'
  if (/\/readme(?:\.[^/]+)?$/i.test(pathname)) return zh ? '固定版 README' : 'Pinned README'
  return pathname.split('/').filter(Boolean).at(-1) ?? hostname
}

export default function SitePageView({ locale, title, description, summary, path, kind, id, alternate, document: article, view }: SitePage) {
  const [catalogQuery,setCatalogQuery] = useState('')
  const zh = locale === 'zh-CN'
  const lang = zh ? 'zh-CN' : 'en'
  const t = (en:string, cn:string) => zh ? cn : en
  const route = (part: string) => (zh ? '/zh' : '') + part
  const name = view?.name ?? 'DevCodex Labs'
  const nav = [[t('Home','首页'),'/'], [t('Projects','项目'),'/projects/'],
    [t('Articles','文章'),'/blog/'],[t('About','关于'),'/about/']] as const
  const source = 'https://github.com/devcodex-labs'
  const navLinks = [...nav.map(([label,url])=>[label,route(url)] as const),['GitHub ↗',source] as const]
  const entries = searchContent(view?.catalog ?? [])
  const projects = entries.filter(item=>item.kind==='project')
  const posts = entries.filter(item=>item.kind==='post')
  const founder = view?.founder
  const facts = view?.project
  const post = view?.post
  const titleBlock = (eyebrow: string) => <div className="page-heading">
    <p className="eyebrow">{eyebrow}</p><h1>{title}</h1>
    <p className="lede">{summary ?? description}</p>
  </div>
  const cards = (entries:CatalogItem[]) => <div className="related-list">{entries.map(item=><Row key={item.path} item={item} zh={zh} home/>)}</div>
  const postRelations = post ? posts.filter(row=>row.path!==path && row.category===posts.find(current=>current.path===path)?.category).slice(0,3) : []
  const sequence = post?.series ? posts.filter(row=>row.series===post.series).sort((a,b)=>(a.seriesOrder??0)-(b.seriesOrder??0)) : []
  const position = sequence.findIndex(row=>row.path===path)
  const relatedProjects = post ? projects.filter(row=>post.projects.includes(row.id??'')) : []
  const home = kind === 'home'
  const catalog = kind && ['projects','blog','category','tag','series'].includes(kind)
  const isArchive = kind === 'category' || kind === 'tag' || kind === 'series'
  const redesign = facts?.id==='flowkit' && facts.maturity==='in-development'
  const devcodex = facts?.id==='devcodex'
  const enhanced = redesign || devcodex || facts?.id==='intent-runtime'
  const projectSources = facts?.sources.filter(url => url !== facts.links.repository && url !== facts.links.docs &&
    !article?.urls?.some(link => !link.image && link.url === url)) ?? []

  return <>
    <a className="skip-link" href="#main" onClick={event=>focusAnchor(event,'main')}>{t('Skip to content','跳到正文')}</a>
    <header id="top" className="site-header">
      <a className="brand" href={route('/')}><img src="/assets/studio/mark.webp" alt="" width="57" height="56"/>{name}</a>
      <nav className="site-nav" aria-label={t('Primary navigation','主导航')}>
        {navLinks.map(([label,url])=><a key={url} href={url} aria-current={(path===url || (url!==route('/') && path?.startsWith(url)))?'page':undefined}>{label}</a>)}
      </nav>
      <div className="header-controls">
        {alternate && <a className="language-link" href={alternate + (catalog ? catalogQuery : '')} lang={t('zh-CN','en-US')}>{t('中文','EN')}</a>}
        <ThemeControl label={t('Light theme','浅色主题')} />
        <details className="mobile-nav" onKeyDown={event=>{
          if (event.key !== 'Escape' || !event.currentTarget.open) return
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }}>
          <summary aria-label={t('Menu','菜单')}><span aria-hidden="true">☰</span></summary>
          <nav aria-label={t('Mobile navigation','移动导航')}>
            {navLinks.map(([label,url])=><a key={url} href={url} aria-current={(path===url || (url!==route('/') && path?.startsWith(url)))?'page':undefined}>{label}</a>)}
          </nav>
        </details>
      </div>
    </header>
    <main id="main" tabIndex={-1} className={kind === "about" && view?.portfolio?.story ? "folio" : undefined}>
      {home ? <Home title={title} zh={zh} projects={projects} posts={posts}/> : catalog && view ? <>
        {isArchive ? <><a className="crumb" href={route('/blog/')}>← {t('All articles','全部文章')}</a><h1>{title}</h1></> :
        <section className={'scene list-scene '+kind}>
          <div className="intro"><h1><span className={title.length>16?"stroke long-name":"stroke"}>{title}</span></h1>
            <p>{kind==='projects'?t('From application frameworks to AI engineering, these are the tools I’ve built in practice.','从应用框架到 AI 软件工程，这里收录了我在实践中积累的工具与组件。'):t('Problems I ran into and the trade-offs I made.','写下开发中遇到的问题，以及我做过的取舍。')}</p>
          </div>
          <Art name={kind==='projects'?'tools':'books'}/>
        </section>}
        <Catalog key={path} archive={isArchive} view={view} zh={zh} project={kind==='projects'} onQueryChange={setCatalogQuery} />
      </> : kind === 'post' && article ? <>
        <ReadingProgress />
        <a className="crumb" href={route('/blog/')}>← {t('All articles','全部文章')}</a>
        <div className="reader story">
          <div className="reader-header">
            <h1>{title}</h1>
            <div className="readmeta">
              <span>{post?.byline.name}</span>
              {post?.publishedAt && <time dateTime={post.publishedAt}>{post.publishedAt.replaceAll('-','.')}</time>}
              {post?.updatedAt && <time dateTime={post.updatedAt}>{t('Updated','更新')} {post.updatedAt}</time>}
              <span>{article.minutes} {t('min read','分钟阅读')}</span>
              {view?.review && <span>{t('Private review','私有审阅')}</span>}
              <ShareLink label={t('Copy link','复制链接')} success={t('Copied','已复制')} failure={t('Copy unavailable','无法复制')} />
            </div>
          </div>
          {article.headings.length > 0 && <details className="toc mobile-toc"><summary>{t('On this page','本文目录')}</summary><ol>
            {article.headings.map(row=><li key={row.id} data-level={row.level}><a href={'#'+row.id}
              onClick={event=>focusAnchor(event,row.id,true)}>{row.title}</a></li>)}</ol></details>}
          <div className="reader-content">
            <ArticleBody document={article} zh={zh} />
            {position >= 0 && <nav className="related-links" aria-label={t('Series navigation','专题导航')}>
              {sequence[position-1] && <a href={sequence[position-1]!.path}>← {sequence[position-1]!.title}</a>}
              {sequence[position+1] && <a href={sequence[position+1]!.path}>{sequence[position+1]!.title} →</a>}
            </nav>}
            {(postRelations.length > 0 || relatedProjects.length > 0) && <section className="section"><h2>{t('Related work','相关内容')}</h2>{cards([...postRelations,...relatedProjects])}</section>}
          </div>
          <aside className="story-aside"><Art name="watch"/>{article.headings.length > 0 && <div className="toc desktop-toc"><h2>{t('On this page','本文目录')}</h2><ol>
            {article.headings.map(row=><li key={row.id} data-level={row.level}><a href={'#'+row.id}
              onClick={event=>focusAnchor(event,row.id,true)}>{row.title}</a></li>)}</ol></div>}</aside>
        </div>
      </> : facts && article ? <>
        <section className="scene project-intro">
          <div className="intro">
            <a className="crumb" href={route('/projects/')}>← {t('All projects','全部项目')}</a>
            <h1><ProjectIcon id={id}/><span className={title.length>16?"stroke long-name":"stroke"}>{title}</span></h1>
            {redesign && <div className="phase">{t('V2 in redesign','V2 重构中')}</div>}
            {article.leadHtml && <div className="lead" dangerouslySetInnerHTML={{__html:article.leadHtml}}/>}
            <div className="actions">
              {facts.links.docs && <a className="ink-link" href={devcodex ? facts.links.repository+(zh?'/blob/main/README.zh-CN.md':'#readme') : facts.links.docs}>{redesign?t('V2 redesign plan','V2 重构计划'):t('Read docs','阅读文档')} ↗</a>}
              <a className="ink-link" href={facts.links.repository+(redesign?'/tree/archive/v1':'')}>{redesign?t('V1 archive','V1 归档'):'GitHub'} ↗</a>
            </div>
          </div>
          <Art name="drawing"/>
        </section>
        <div className="reader project-detail">
          <div className={enhanced?'reader-content project-feature':'reader-content'}>
            {enhanced && <ProjectOverview id={facts.id} zh={zh}/>}
            {article.html && <ArticleBody document={article} zh={zh} compactCopy={enhanced} />}
            <ProjectRelations relations={view?.relations ?? []} projects={projects} zh={zh} />
          </div>
          <aside className="toc facts"><h2 id="project-facts" tabIndex={-1}>{t('Project facts','项目资料')}</h2>
            <dl><dt>{t('Maturity','成熟度')}</dt><dd>{redesign?t('V2 in redesign','V2 重构中'):factLabel(facts.maturity,zh)}</dd><dt>{t('License','许可')}</dt><dd>{facts.license.spdx ?? factLabel(facts.license.kind,zh)}</dd>
              <dt>{t('Distribution','分发')}</dt><dd>{factLabel(facts.distribution,zh)}</dd></dl>
            {redesign ? <ul>
              <li><a href={facts.links.docs}>{t('V2 requirements','V2 总需求')} ↗</a></li>
              <li><a href={facts.links.repository+'/tree/archive/v1'}>{t('V1 archive','V1 归档')} ↗</a></li>
              <li><a href={facts.sources.find(url=>url.endsWith('/LICENSE'))}>{t('V1 license','V1 许可')} ↗</a></li>
            </ul> : devcodex ? <ul>
              <li><a href={facts.links.repository+'/blob/main/CHANGELOG.md'}>{t('Changelog','版本变更记录')} ↗</a></li>
              <li><a href={facts.links.repository+'/blob/main/LICENSE'}>{t('License','软件许可')} ↗</a></li>
              <li><a href="https://www.npmjs.com/package/devcodex">npm ↗</a></li>
            </ul> : projectSources.length > 0 && <ul>{projectSources.map(url=><li key={url}><a href={url}>{sourceLabel(url,zh)} ↗</a></li>)}</ul>}</aside>
        </div>
      </> : kind === 'about' ? <>
        {founder && view?.portfolio ? <AboutPortfolio title={title} founder={founder} portfolio={view.portfolio} projects={projects} lang={lang} organization={source} /> : founder ? <>
          <section className="founder-panel" id="founder">
            <div>{titleBlock(t('Independent engineering lab','独立技术实验室'))}
              <p>{founder.summary[lang]}</p></div>
            <div className="founder-profile">
              {founder.avatar && <img src={founder.avatar} width="96" height="96" alt="" />}
              <h2>{founder.name}</h2><small className="item-category">{t('Founder · Independent maintainer','创始人 · 独立维护者')}</small>
              <a href={'https://github.com/'+founder.github}>{'@'+founder.github} ↗</a>
              {founder.links?.filter(link=>link!=='https://github.com/'+founder.github).map(link=><a key={link} href={link}>{new URL(link).hostname} ↗</a>)}
            </div>
          </section>
          {projects.some(item=>founder.projects?.includes(item.id??'')) && <section className="section">
            <h2>{t('Selected work','代表作品')}</h2>{cards(projects.filter(item=>founder.projects?.includes(item.id??'')))}
          </section>}
        </> : titleBlock(t('Independent engineering lab','独立技术实验室'))}
      </> : kind === 'ecosystem' && view ? <>
        {titleBlock(t('Technology landscape','技术方向'))}
        <EcosystemAtlas categories={view.taxonomies.categories} projects={projects} relations={view.relations ?? []} zh={zh} />
        <section className="section"><h2>{t('Interactive examples','交互示例')}</h2><RequestDemo zh={zh}/><WorkflowDemo zh={zh} projects={projects}/></section>
      </> : kind === 'docs' ? <>
        {titleBlock(t('Project documentation','独立项目文档'))}
        <ul className="docs-list">{view?.documents?.filter(item=>item.links.docs).map(item=><li key={item.id}><a href={item.links.docs}>{item.name} ↗</a></li>)}</ul>
      </> : <>
        {titleBlock('404')}
        <a className="primary" href={route('/')}>{t('Back home','回到首页')}</a>
      </>}
    </main>
    <SiteFooter zh={zh}/>
  </>
}
