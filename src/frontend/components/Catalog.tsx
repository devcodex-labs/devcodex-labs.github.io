import { useEffect, useRef, useState } from 'react'
import { searchContent, type SearchFilters } from '../features/search.js'
import { factLabel } from '../features/labels.js'
import type { CatalogItem, SiteView, Taxon } from '../../types/site.js'

import { groupProjects, topics } from '../features/studio.js'
import { ProjectHighlights, ProjectGroups, Connections } from './Projects.js'
import { ArticleFocus, ArticleList, Series } from './Articles.js'
import { Releases } from './Journal.js'
const pkey = (key: keyof SearchFilters) => key === 'query' ? 'q' : key === 'maturity' ? 'status' : key
const keys = ['query','category','tag','series','maturity','license','scope','group','topic','month'] as const
function queryString(filters: SearchFilters, page: number) {
  const params = new URLSearchParams()
  for (const key of keys) if (filters[key]) params.set(pkey(key),filters[key]!)
  if (page > 1) params.set('page',String(page))
  return params.size ? '?' + params : ''
}

function readFilters(items: CatalogItem[], project: boolean): { filters: SearchFilters; page: number } {
  const params = new URLSearchParams(window.location.search)
  const filters: SearchFilters = { query: params.get('q')?.slice(0,160) ?? '' }
  for (const key of ['category','tag','series','maturity','license'] as const) {
    if (project ? key === 'series' : key === 'maturity' || key === 'license') continue
    const value = params.get(pkey(key))
    if (value && items.some(item => key === 'tag' ? item.tags.includes(value) : item[key] === value)) filters[key] = value
  }
  const scope=params.get('scope'), topic=params.get('topic')
  const group=params.get('group')
  if (project && group && groupProjects(items).some(row=>row.key===group)) {
    filters.group=group
    delete filters.category
  }
  const month=params.get('month')
  if(!project && month && items.some(item=>item.date?.slice(0,7)===month)) filters.month=month
  if (project && (scope==='other'||scope==='released'||scope==='all')) filters.scope=scope
  if (!project && topic && topics.some(([key])=>key===topic)) filters.topic=topic
  const page = Number(params.get('page') ?? 1)
  return { filters, page: Number.isSafeInteger(page) && page > 0 ? page : 1 }
}

export default function Catalog({ view, zh, project, archive, onQueryChange }: {
  view: SiteView; zh: boolean; project: boolean; archive:boolean; onQueryChange: (query: string) => void
}) {
  const [filters, setFilters] = useState<SearchFilters>({})
  const [page, setPage] = useState(1)
  const [index, setIndex] = useState<CatalogItem[]>()
  const [unavailable, setUnavailable] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const focusAfterPage = useRef(false)
  const t = (en: string, cn: string) => zh ? cn : en
  const lang = zh ? 'zh-CN' : 'en'
  const query = Boolean(filters.query?.trim())
  const category = (id: string) => view.taxonomies.categories.find(row => row.id === id)?.title[lang] ?? id

  useEffect(() => {
    const read = () => { const state = readFilters(view.catalog,project); setFilters(state.filters); setPage(state.page) }
    read()
    setHydrated(true)
    window.addEventListener('popstate',read)
    return () => window.removeEventListener('popstate',read)
  }, [view.catalog,project])
  useEffect(() => {
    if (!query || index || unavailable) return
    const controller = new AbortController()
    void fetch('/site-data/search-' + (zh ? 'zh' : 'en') + '.json',{ signal:controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Search index unavailable')
        return response.json() as Promise<CatalogItem[]>
      }).then(setIndex).catch(() => { if (!controller.signal.aborted) setUnavailable(true) })
    return () => controller.abort()
  }, [query,index,unavailable,zh])

  function update(next: SearchFilters, number: number, focusResults = false) {
    focusAfterPage.current = focusResults
    if (next.query===filters.query || !Object.keys(next).length)
      window.history.pushState(window.history.state,'',window.location.pathname+queryString(next,number))
    setFilters(next)
    setPage(number)
  }

  const entries = view.catalog.map(item => ({ ...item,text: index?.find(match => match.path === item.path)?.text ?? '' }))

  const limit = project ? Math.max(entries.length,1) : 6
  const scope = filters.maturity ? 'all' : filters.scope ?? 'all'
  const groups = project ? groupProjects(entries) : []
  const candidates = groups.find(group=>group.key===filters.group)?.rows ?? entries
  const filtered = searchContent(candidates,filters).filter(row=>project ?
    scope==='all' || (row.maturity==='released')===(scope==='released') :
    !filters.topic || row.topics?.includes(filters.topic))
  const totalPages = Math.max(1,Math.ceil(filtered.length / limit))
  const activePage = Math.min(page,totalPages)
  const visible = hydrated ? filtered.slice((activePage-1)*limit,activePage*limit) : filtered
  const pendingSearch = query && !index && !unavailable
  useEffect(() => {
    if (!hydrated) return
    const search = queryString(filters,pendingSearch ? page : activePage)
    if (window.location.search !== search) {
      window.history.replaceState(window.history.state,'',window.location.pathname + search + window.location.hash)
    }
    onQueryChange(search)
    if (!pendingSearch && activePage !== page) setPage(activePage)
    if (focusAfterPage.current) {
      focusAfterPage.current = false
      resultHeading.current?.focus({ preventScroll:true })
      resultHeading.current?.scrollIntoView({ block:'start' })
    }
  }, [hydrated,filters,page,activePage,pendingSearch,onQueryChange])
  const choices = (items: Taxon[]) => items.map(item => [item.id,item.title[lang] ?? item.id])
  const activeChoices = (items: Taxon[], used: (item: CatalogItem, id: string) => boolean) =>
    choices(items.filter(taxon => view.catalog.some(item => used(item,taxon.id))))
  const categories = activeChoices(view.taxonomies.categories,(item,id)=>item.category===id)
  const properties = (values: (string | undefined)[]) => [...new Set(values.filter((value): value is string=>Boolean(value)))].sort()
    .map(value=>[value,factLabel(value,zh)])
  function select(key: keyof SearchFilters, title: string, options: string[][]) {
    if (!options.length) return null
    return <label>{title}<select value={filters[key] ?? ''} onChange={event=>{
      const next={ ...filters,[key]:event.target.value }
      if (key==='group') delete next.category
      if (key==='maturity') delete next.scope
      update(next,1)
    }}>
      <option value="">{t('All','全部')}</option>
      {options.map(([value,name])=><option key={value} value={value}>{name}</option>)}
    </select></label>
  }

  const released = entries.filter(row=>row.maturity==='released').length
  const clear = ()=>{update({},1);searchInput.current?.focus()}
  const months=Array.from(new Set(entries.flatMap(row=>row.date?[row.date.slice(0,7)]:[]))).sort().reverse()
  const options=(
    <div className="side">
      <h3>{t('Categories','文章分类')}</h3>
      {[['',t('All','全部')], ...categories].map(([id,label])=>
        <button className="cat" key={id} aria-pressed={(filters.category??'')===id}
          onClick={()=>update({...filters,category:id||undefined},1)}>
          {id?category(id)==='应用与数据基础设施'?'应用与数据':label:label}
          <span>{id?entries.filter(e=>e.category===id).length:entries.length}</span>
        </button>)}
      {view.taxonomies.series.filter(series=>entries.some(e=>e.series===series.id)).map(series=>
        <div key={series.id}><h3>{t('Series','专题')}</h3>
          <a className="cat" href={(zh?'/zh':'')+'/blog/series/'+series.id+'/'}>{series.title[lang]} <span>↗</span></a>
        </div>)}
      <h3>{t('Archive','时间归档')}</h3>
      {months.map(month=><button key={month} className="cat" aria-pressed={filters.month===month}
        onClick={()=>update({...filters,month:filters.month===month?undefined:month},1)}>
        {zh?month.replace('-',' 年 ')+' 月':new Date(month+'-01T00:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',timeZone:'UTC'})}
        <span>{entries.filter(e=>e.date?.startsWith(month)).length}</span>
      </button>)}
      <h3>{t('Topics','常用标签')}</h3>
      <div className="labels">
        {topics.map(([id,en,cn])=><button key={id} aria-pressed={filters.topic===id}
          onClick={()=>update({...filters,topic:filters.topic===id?undefined:id},1)}>{zh?cn:en}</button>)}
        {activeChoices(view.taxonomies.tags,(item,id)=>item.tags.includes(id)).map(([id,label])=>
          <button key={id} aria-pressed={filters.tag===id} onClick={()=>update({...filters,tag:filters.tag===id?undefined:id},1)}>{label}</button>)}
      </div>
    </div>
  )
  const numberButtons=Array.from({length:totalPages},(_,i)=>i+1)
    .filter(n=>n===1||n===totalPages||Math.abs(n-activePage)<2)
  const pagination=hydrated && totalPages>1 && <nav className="pages21" aria-label={t('Pagination','分页')}>
    {activePage>1 && <button onClick={()=>update(filters,activePage-1,true)}>← {t('Previous','上一页')}</button>}
    {numberButtons.map((n,i)=><span key={n}>
      {n-(numberButtons[i-1]??0)>1 && '…'}
      <button aria-current={activePage===n?'page':undefined} onClick={()=>update(filters,n,true)}>{n}</button>
    </span>)}
    {activePage<totalPages && <button onClick={()=>update(filters,activePage+1,true)}>{t('Next','下一页')} →</button>}
  </nav>
  const active=keys.some(key=>filters[key]&&filters[key]!=='all')
  const feedback=<>
    {unavailable && query && <p role="status">{t('Full text unavailable. Searching titles, tags and summaries.','全文索引不可用，目前按标题、标签和摘要匹配。')}</p>}
    {pendingSearch && <p role="status">{t('Searching…','正在加载全文索引…')}</p>}
    {!visible.length && !pendingSearch && <p className="empty" role="status">{t('No matches.','没有符合条件的条目。')} <button onClick={clear}>{t('Reset','清除筛选')}</button></p>}
  </>
  const advanced=<details className="advanced" onKeyDown={event=>{
    if (event.key==='Escape') {
      event.currentTarget.open=false
      event.currentTarget.querySelector('summary')?.focus()
    }
  }} onBlur={event=>{
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open=false
  }}>
    <summary>{t('Filters','筛选')}</summary><div>
      {project ? select('group',t('Project group','项目分组'),groups.map(g=>[g.key,g.title[zh?1:0]!])) :
        select('topic',t('Topic','主题'),topics.map(([id,en,cn])=>[id,zh?cn:en]))}
      {(!project || filters.category) && select('category',t('Category','分类'),categories)}
      {select('tag',t('Tag','标签'),activeChoices(view.taxonomies.tags,(item,id)=>item.tags.includes(id)))}
      {project ? <>
        {select('maturity',t('Maturity','成熟度'),properties(view.catalog.map(item=>item.maturity)))}
        {select('license',t('License','许可'),properties(view.catalog.map(item=>item.license)))}
      </> : select('series',t('Series','专题'),activeChoices(view.taxonomies.series,(item,id)=>item.series===id))}
    </div>
  </details>
  const searchLabel=project?t('Search projects','搜索项目'):t('Search articles','搜索文章')
  return <div className="journal">
    {project?<ProjectHighlights zh={zh} items={entries}/>:!archive && <ArticleFocus zh={zh} view={view}/>}
    <div id={project?'catalog-start':undefined} className={project?'pickbar':'blogbar'}>
      <h2>{project?t('Project directory','项目目录'):archive?t('Articles','文章'):t('All articles','全部文章')}</h2>
      {project && <div className="options21">
        {([['all',t('All','全部'),entries.length],['released',t('Released','已发布'),released],
          ['other',t('Other stages','其他阶段'),entries.length-released]] as const).map(([id,label,count])=>
          <button key={id} aria-pressed={scope===id&&!filters.maturity}
            onClick={()=>update({...filters,maturity:undefined,scope:id==='all'?undefined:id},1)}>{label} {count}</button>)}
      </div>}
      <div className="tools21">
        {advanced}
        <label className="lookup">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg>
          <input type="search" ref={searchInput} aria-label={searchLabel} placeholder={searchLabel} maxLength={160} value={filters.query??''} onChange={e=>update({...filters,query:e.target.value},1)}/>
        </label>
      </div>
    </div>
    {active && <div className="filtered" role="status">{t('Matches','匹配结果')} {filtered.length} <button onClick={clear}>{t('Reset','清除筛选')}</button></div>}
    <section className={project?'directory':'articlegrid'} aria-labelledby="catalog-results">
      {!project && <aside>{options}</aside>}
      <div className="items21">
        <h2 id="catalog-results" className="sr-only" ref={resultHeading} tabIndex={-1}>{t('Results','结果')}</h2>
        {feedback}
        {project?<ProjectGroups items={visible} zh={zh}/>:<ArticleList items={visible} zh={zh} view={view}/>}
        {pagination}
      </div>
    </section>
    {project?<><Connections zh={zh} items={entries}/><Releases zh={zh}/></>:!archive && <Series view={view} zh={zh}/>}
  </div>
}
