import { useState, type MouseEvent } from 'react'
import EcosystemAtlas, { ProjectRelations } from '../components/EcosystemAtlas.js'
import { factLabel } from '../features/labels.js'
import { searchContent } from '../features/search.js'
import ThemeControl from '../components/ThemeControl.js'
import ArticleBody from '../components/ArticleBody.js'
import AboutPortfolio from '../components/AboutPortfolio.js'
import Catalog, { ItemCard } from '../components/Catalog.js'
import RequestDemo from '../components/RequestDemo.js'
import WorkflowDemo from '../components/WorkflowDemo.js'
import ProjectDiagram from '../components/ProjectDiagram.js'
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
  const nav = [[t('Home','首页'),'/'], [t('Projects','项目'),'/projects/'], [t('Ecosystem','技术生态'),'/ecosystem/'],
    [t('Blog','博客'),'/blog/'],[t('About','创始人'),'/about/']] as const
  const source = 'https://github.com/devcodex-labs'
  const navLinks = [...nav.map(([label,url])=>[label,route(url)] as const),['GitHub ↗',source] as const]
  const category = (entry: CatalogItem) => view?.taxonomies.categories.find(taxon=>taxon.id===entry.category)?.title[lang] ?? entry.category
  const entries = searchContent(view?.catalog ?? [])
  const projects = entries.filter(item=>item.kind==='project')
  const featured = projects.filter(item=>item.featured)
  const posts = entries.filter(item=>item.kind==='post')
  const founder = view?.founder
  const facts = view?.project
  const post = view?.post
  const titleBlock = (eyebrow: string) => <div className="page-heading">
    <p className="eyebrow">{eyebrow}</p><h1>{title}</h1>
    {kind === 'project' ? article?.leadHtml && <div className="lede" dangerouslySetInnerHTML={{ __html:article.leadHtml }} /> :
      <p className="lede">{kind==='projects' ? t('Find the right tool by engineering problem. Explore each project’s design, architecture, use cases and evidence.','按工程问题寻找合适的工具，查看各项目的设计、架构、使用场景与证据。') : summary ?? description}</p>}
  </div>
  const cards = (entries: CatalogItem[], layout = '') => <div className={'item-grid ' + layout}>{entries.map(entry=>
    <ItemCard key={entry.path} item={entry} label={entry.kind==='project'?t('Explore project','项目详情'):t('Read article','阅读文章')} category={category(entry)} row={layout==='editorial-rows'} />)}</div>
  const postRelations = post ? posts.filter(row=>row.path!==path && row.category===posts.find(current=>current.path===path)?.category).slice(0,3) : []
  const sequence = post?.series ? posts.filter(row=>row.series===post.series).sort((a,b)=>(a.seriesOrder??0)-(b.seriesOrder??0)) : []
  const position = sequence.findIndex(row=>row.path===path)
  const relatedProjects = post ? projects.filter(row=>post.projects.includes(row.id??'')) : []
  const home = kind === 'home'
  const catalog = kind && ['projects','blog','category','tag','series'].includes(kind)
  const isArchive = kind === 'category' || kind === 'tag' || kind === 'series'
  const archiveLinks = kind === 'blog' && view ? (['category','tag','series'] as const).flatMap(type => {
    const items = type === 'category' ? view.taxonomies.categories : type === 'tag' ? view.taxonomies.tags : view.taxonomies.series
    return items.filter(taxon => posts.some(entry => type === 'tag' ? entry.tags.includes(taxon.id) : entry[type] === taxon.id))
      .map(row => <a key={type+row.id} href={route('/blog/'+type+'/'+row.id+'/')}>{row.title[lang] ?? row.id}</a>)
  }) : []
  const projectSources = facts?.sources.filter(url => url !== facts.links.repository && url !== facts.links.docs &&
    !article?.urls?.some(link => !link.image && link.url === url)) ?? []

  return <>
    <a className="skip-link" href="#main" onClick={event=>focusAnchor(event,'main')}>{t('Skip to content','跳到正文')}</a>
    <header className="site-header">
      <a className="brand" href={route('/')}><span className="brand-mark" aria-hidden="true">D</span>{name}</a>
      <nav className="site-nav" aria-label={t('Primary navigation','主导航')}>
        {navLinks.map(([label,url])=><a key={url} href={url} aria-current={path===url?'page':undefined}>{label}</a>)}
      </nav>
      <div className="header-controls">
        {alternate && <a className="language-link" href={alternate + (catalog ? catalogQuery : '')} lang={t('zh-CN','en-US')}>{t('中文','English')}</a>}
        <ThemeControl label={t('Light theme','浅色主题')} />
        <details className="mobile-nav" onKeyDown={event=>{
          if (event.key !== 'Escape' || !event.currentTarget.open) return
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }}>
          <summary aria-label={t('Menu','菜单')}><span aria-hidden="true">☰</span></summary>
          <nav aria-label={t('Mobile navigation','移动导航')}>
            {navLinks.map(([label,url])=><a key={url} href={url} aria-current={path===url?'page':undefined}>{label}</a>)}
          </nav>
        </details>
      </div>
    </header>
    <main id="main" tabIndex={-1}>
      {home ? <>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">{name} · {t('Independent engineering lab','独立技术实验室')}</p>
            <h1>{t('Engineering infrastructure ','为 AI 时代构建')}<em>{t('for the AI era.','工程基础设施。')}</em></h1>
            <p className="lede">{t('Building software engineering tools, agent infrastructure, and application frameworks.','构建软件工程工具、Agent 基础设施与应用框架。')}</p>
            <div className="actions"><a className="primary" href={route('/projects/')}>{t('Explore projects','探索项目')} →</a>
              <a className="secondary" href={route('/blog/')}>{t('Read the blog','阅读博客')}</a></div>
            {founder && <a className="founder-link" href={route('/about/')}>{t('Maintained by','独立维护者')} {founder.name} →</a>}
          </div>
          <RequestDemo zh={zh} />
        </section>
        {Boolean(projects.length) && <nav className="project-strip" aria-label={t('Featured navigation','项目快捷入口')}>
          {projects.slice(0,4).map(item=><a href={item.path} key={item.path}>{item.title} <span aria-hidden="true">↗</span></a>)}
        </nav>}
        {projects.length > 0 && <section className="section r05-work"><p className="eyebrow">{t('Selected work','代表作品')}</p>
          <div className="r05-work-heading"><h2>{t('Engineering in practice','工程实践')}</h2>
            <a href={route('/projects/')}>{t('All '+projects.length+' projects','全部 '+projects.length+' 个项目')} <span aria-hidden="true">→</span></a>
          </div>
          <div className="item-grid selected-projects">{(featured.length ? featured : projects).slice(0,9).map(item=>
            <ItemCard key={item.path} item={item} label={t('Explore project','项目详情')} category={category(item)}
              facts={item.maturity ? factLabel(item.maturity,zh) : undefined}
              visual={item.id ? <div className="r05-card-visual"><ProjectDiagram id={item.id} zh={zh} /></div> : undefined} />)}
          </div>
        </section>}
        <WorkflowDemo zh={zh} projects={projects} />
        <section className="section directions"><p className="eyebrow">{t('Technology landscape','技术方向')}</p>
          <h2>{t('Independent, composable tools','独立可用，按需组合')}</h2>
          <a href={route('/ecosystem/')}>{t('Explore the ecosystem','浏览技术生态')} →</a>
        </section>
        {posts.length > 0 && <section className="section"><p className="eyebrow">{t('Engineering notes','工程笔记')}</p>
          <h2>{t('Latest writing','最新文章')}</h2>{cards(posts.slice(0,3),'editorial-rows')}</section>}
      </> : catalog && view ? <>
        {kind==='projects' && <div className="crumb"><a href={route('/')}>{t('Home','首页')}</a><span aria-hidden="true">›</span>{t('Projects','项目')}</div>}
        {isArchive && <a className="crumb" href={route('/blog/')}>{t('Back to articles','返回文章列表')}</a>}
        {titleBlock(kind==='projects'? t('Project directory','项目目录'):t('Engineering notes','技术博客'))}
        {archiveLinks.length > 0 && <nav className="archive-links" aria-label={t('Archives','归档')}>{archiveLinks}</nav>}
        <Catalog view={view} zh={zh} project={kind==='projects'} onQueryChange={setCatalogQuery} />
      </> : kind === 'post' && article ? <>
        <ReadingProgress />
        <a className="crumb" href={route('/blog/')}>{t('Blog','博客')} /</a>
        <div className="reader">
          <div className="reader-header">
            {titleBlock(t('Engineering notes','技术博客'))}
            <div className="readmeta">
              <span>{founder?.name ?? post?.author}</span>
              {post?.publishedAt && <time dateTime={post.publishedAt}>{post.publishedAt}</time>}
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
          {article.headings.length > 0 && <aside className="toc desktop-toc"><h2>{t('On this page','本文目录')}</h2><ol>
            {article.headings.map(row=><li key={row.id} data-level={row.level}><a href={'#'+row.id}
              onClick={event=>focusAnchor(event,row.id,true)}>{row.title}</a></li>)}</ol></aside>}
        </div>
      </> : facts && article ? <>
        <a className="crumb" href={route('/projects/')}>{t('Projects','项目')} /</a>
        <div className="reader project-detail">
          <div className="reader-content">
            {titleBlock(t('Project overview','项目概览'))}
            <div className="actions"><a className="primary" href={facts.links.repository}>{t('Source on GitHub','GitHub 源码')} ↗</a>
              {facts.links.docs && <a className="secondary" href={facts.links.docs}>{t('Documentation','项目文档')} ↗</a>}
              <a className="mobile-project-facts" href="#project-facts" onClick={event=>focusAnchor(event,'project-facts',true)}>
                {t('Project facts','项目资料')} ↓
              </a>
            </div>
            <ArticleBody document={article} zh={zh} />
            <ProjectRelations relations={view?.relations ?? []} projects={projects} zh={zh} />
          </div>
          <aside className="toc facts"><h2 id="project-facts" tabIndex={-1}>{t('Project facts','项目资料')}</h2>
            <dl><dt>{t('Maturity','成熟度')}</dt><dd>{factLabel(facts.maturity,zh)}</dd><dt>{t('License','许可')}</dt><dd>{facts.license.spdx ?? factLabel(facts.license.kind,zh)}</dd>
              <dt>{t('Distribution','分发')}</dt><dd>{factLabel(facts.distribution,zh)}</dd></dl>
            {projectSources.length > 0 && <ul>{projectSources.map(url=><li key={url}><a href={url}>{sourceLabel(url,zh)} ↗</a></li>)}</ul>}</aside>
        </div>
      </> : kind === 'about' ? <>
        {founder && view?.portfolio ? <AboutPortfolio founder={founder} portfolio={view.portfolio} projects={projects} lang={lang} organization={source} /> : founder ? <>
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
            <h2>{t('Selected work','代表作品')}</h2>{cards(projects.filter(item=>founder.projects?.includes(item.id??'')),'editorial-rows')}
          </section>}
        </> : titleBlock(t('Independent engineering lab','独立技术实验室'))}
      </> : kind === 'ecosystem' && view ? <>
        {titleBlock(t('Technology landscape','技术方向'))}
        <EcosystemAtlas categories={view.taxonomies.categories} projects={projects} relations={view.relations ?? []} zh={zh} />
      </> : kind === 'docs' ? <>
        {titleBlock(t('Project documentation','独立项目文档'))}
        <ul className="docs-list">{view?.documents?.filter(item=>item.links.docs).map(item=><li key={item.id}><a href={item.links.docs}>{item.name} ↗</a></li>)}</ul>
      </> : <>
        {titleBlock('404')}
        <a className="primary" href={route('/')}>{t('Back home','回到首页')}</a>
      </>}
    </main>
    <footer className="site-footer"><span>{name}</span><nav aria-label={t('Footer','页脚')}>
      <a href={route('/docs/')}>{t('Docs','文档')}</a><a href={source}>GitHub</a>
      <a href="https://github.com/devcodex-labs/devcodex">DevCodex</a>
      <a href="https://devcodex-labs.github.io/vextjs/">VextJS</a>
      <a href="https://github.com/devcodex-labs/nacos">Nacos</a>
      <a href="https://github.com/devcodex-labs/opentelemetry">OpenTelemetry</a>
    </nav></footer>
  </>
}
