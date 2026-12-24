import { useEffect, useRef, useState } from 'react'
import { searchContent, type SearchFilters } from '../features/search.js'
import { factLabel } from '../features/labels.js'
import type { CatalogItem, SiteView, Taxon } from '../../types/site.js'

import { projectLabels, topics, preferred } from '../features/studio.js'
import { Row,Stripe } from './Studio.js'
const pkey = (key: keyof SearchFilters) => key === 'query' ? 'q' : key === 'maturity' ? 'status' : key
const keys = ['query','category','tag','series','maturity','license','scope','topic'] as const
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
  if (project && (scope==='other'||scope==='released'||scope==='all')) filters.scope=scope
  if (!project && topic && topics.some(([key])=>key===topic)) filters.topic=topic
  const page = Number(params.get('page') ?? 1)
  return { filters, page: Number.isSafeInteger(page) && page > 0 ? page : 1 }
}

export default function Catalog({ view, zh, project, onQueryChange }: {
  view: SiteView; zh: boolean; project: boolean; onQueryChange: (query: string) => void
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

  const limit = project ? 6 : 9
  const scope = filters.maturity ? 'all' : filters.scope ?? (query?'all':'released')
  const normal = !keys.some(key=>key!=='scope' && filters[key]) && scope==='released'
  const matches = searchContent(entries,filters).filter(row=>project ?
    scope==='all' || (row.maturity==='released')===(scope==='released') :
    !filters.topic || row.topics?.includes(filters.topic))
  const filtered = project && normal ? preferred(matches) : matches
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
    return <label>{title}<select value={filters[key] ?? ''} onChange={event=>update({ ...filters,[key]:event.target.value },1)}>
      <option value="">{t('All','全部')}</option>
      {options.map(([value,name])=><option key={value} value={value}>{name}</option>)}
    </select></label>
  }

  const tabs = project ? projectLabels : topics
  const key = project ? 'category' : 'topic'
  const released = entries.filter(row=>row.maturity==='released').length
  const partitions = new Map<string,CatalogItem[]>()
  for (const row of visible) {
    const year = query ? t('Results','搜索结果') : row.date?.slice(0,4) || t('Draft','草稿')
    if (!partitions.has(year)) partitions.set(year,[])
    partitions.get(year)!.push(row)
  }
  const rows = (items:CatalogItem[])=>items.map(item=><Row key={item.path} item={item} zh={zh} fullDate={query}/>)
  const clear = ()=>{update({},1);searchInput.current?.focus()}
  return <>
    <div className="filters">
      <div className="tabs">
        {([['',t('All','全部')],...tabs.map(tab=>[tab[0],tab[zh?2:1]])] as [string,string][]).map(([value,label])=>
          <button key={value} aria-pressed={(filters[key]??'')===value} onClick={()=>update({...filters,[key]:value},1)}>{label}</button>)}
      </div>
      <label className="lookup">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg>
        <input type="search" ref={searchInput} aria-label={project?t('Search projects','搜索项目'):t('Search articles','搜索文章')} placeholder={project?t('Search projects','搜索项目'):t('Search articles','搜索文章')} maxLength={160} value={filters.query??''} onChange={e=>update({...filters,query:e.target.value},1)}/>
      </label>
    </div>
    <div className="options">
      {project && <>
        <button aria-pressed={scope==='released'} onClick={()=>update({...filters,maturity:undefined,scope:'released'},1)}>{t('Released','已发布')} {released}</button>
        <button aria-pressed={scope==='other'} onClick={()=>update({...filters,maturity:undefined,scope:'other'},1)}>{t('Other stages','其他阶段')} {entries.length-released}</button>
        {scope==='all'&&<span>{filters.maturity?factLabel(filters.maturity,zh):t('All stages','全部阶段')}</span>}
      </>}
      <details className="advanced"><summary>{t('Filters','筛选')}</summary><div>
        {!project && select('category',t('Category','分类'),categories)}
        {select('tag',t('Tag','标签'),activeChoices(view.taxonomies.tags,(item,id)=>item.tags.includes(id)))}
        {project ? <>
          {select('maturity',t('Maturity','成熟度'),properties(view.catalog.map(item=>item.maturity)))}
          {select('license',t('License','许可'),properties(view.catalog.map(item=>item.license)))}
        </> : select('series',t('Series','专题'),activeChoices(view.taxonomies.series,(item,id)=>item.series===id))}
      </div></details>
      {keys.some(key=>filters[key]) && <button onClick={clear}>{t('Reset','清除筛选')}</button>}
    </div>
    <section className="results" aria-labelledby="catalog-results">
      <h2 id="catalog-results" className="sr-only" ref={resultHeading} tabIndex={-1}>{t('Results','结果')}</h2>
      {unavailable && query && <p role="status">{t('Full text unavailable. Searching titles, tags and summaries.','全文索引不可用，目前按标题、标签和摘要匹配。')}</p>}
      {pendingSearch && <p role="status">{t('Searching…','正在加载全文索引…')}</p>}
      {!visible.length && !pendingSearch && <p role="status">{t('No matches.','没有符合条件的条目。')}<button onClick={clear}>{t('Reset','清除筛选')}</button></p>}
      {project ? visible.length>0 && <>
        {normal && activePage===1 && <Stripe title={t('Selected work','代表项目')}>{rows(visible.slice(0,3))}</Stripe>}
        {(normal && activePage===1 ? visible.length>3 : true) && <Stripe title={normal?t('More projects','更多项目'):t('Projects','项目')}>
          {rows(visible.slice(normal && activePage===1 ? 3 : 0))}
        </Stripe>}
      </> : [...partitions].map(([year,items])=><Stripe key={year} title={year+(!query && zh && /^\d{4}$/.test(year)?' 年':'')}>{rows(items)}</Stripe>)}
      {project && !hydrated && <noscript><Stripe title={t('Other stages','其他阶段')}>{rows(entries.filter(i=>i.maturity!=='released'))}</Stripe></noscript>}
      {hydrated && totalPages>1 && <nav className="pager" aria-label={t('Pagination','分页')}>
        {activePage>1 && <button onClick={()=>update(filters,activePage-1,true)}>← {t('Previous','上一页')}</button>}
        {activePage<totalPages && <button onClick={()=>update(filters,activePage+1,true)}>{t('Next','下一页')} →</button>}
        <span role="status">{activePage} / {totalPages}</span>
      </nav>}
    </section>
  </>
}
