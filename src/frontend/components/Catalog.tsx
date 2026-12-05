import { useEffect, useRef, useState, type ReactNode } from 'react'
import { searchContent, type SearchFilters } from '../features/search.js'
import { factLabel } from '../features/labels.js'
import type { CatalogItem, SiteView, Taxon } from '../../types/site.js'

const limit = 9
const pkey = (key: keyof SearchFilters) => key === 'query' ? 'q' : key === 'maturity' ? 'status' : key
const keys = ['query','category','tag','series','maturity','license'] as const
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
  const page = Number(params.get('page') ?? 1)
  return { filters, page: Number.isSafeInteger(page) && page > 0 ? page : 1 }
}

export function ItemCard({ item, label, category, row = false, facts, visual }: {
  item: CatalogItem; label: string; category: string; row?: boolean; facts?: string; visual?: ReactNode
}) {
  const frame = useRef(0)
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[])
  return <a className={row ? "item-card item-row gradient-surface" : "item-card gradient-surface"} href={item.path} onPointerLeave={event=>{
    cancelAnimationFrame(frame.current)
    frame.current = 0
    event.currentTarget.style.removeProperty("--glow-x")
    event.currentTarget.style.removeProperty("--glow-y")
  }} onPointerMove={event=>{
    if (event.pointerType !== 'mouse' || frame.current || !matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return
    const node = event.currentTarget, x = event.clientX, y = event.clientY
    frame.current = requestAnimationFrame(()=>{
      const rect = node.getBoundingClientRect()
      node.style.setProperty('--glow-x', Math.round(x-rect.left) + 'px')
      node.style.setProperty('--glow-y', Math.round(y-rect.top) + 'px')
      frame.current = 0
    })
  }}>
    {visual ?? <div className={'item-visual visual-' + item.kind} aria-hidden="true">
      <span>{item.kind === 'project' ? item.title.split(/\s+/).slice(0,2).map(word=>word[0]).join('') : '≡'}</span>
    </div>}
    <div className="item-copy">
      <small className="item-category">{category}</small>
      <h3>{item.title}</h3><p>{item.summary}</p>
      {facts && <small className="item-facts">{facts}</small>}
      <span className="card-link">{label} <span className="gradient-arrow" aria-hidden="true">→</span></span>
    </div>
  </a>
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
    setFilters(next)
    setPage(number)
  }

  const entries = view.catalog.map(item => ({ ...item,text: index?.find(match => match.path === item.path)?.text ?? '' }))
  const featured = !project && !keys.some(key=>filters[key]) ? entries.find(item=>item.featured) : undefined
  const allMatches = searchContent(entries,filters)
  const filtered = featured ? allMatches.filter(row=>row.path!==featured.path) : allMatches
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
  return <>
    {featured && activePage===1 && <a className="gradient-surface featured-note" href={featured.path}>
      <div><small className="item-category">{t('Featured','精选')}</small><h2>{featured.title}</h2><p>{featured.summary}</p>
        <span className="card-link">{t('Read article','阅读文章')} <span className="gradient-arrow" aria-hidden="true">→</span></span></div>
      <div className="item-visual visual-post" aria-hidden="true"><span>≡</span></div>
    </a>}
    {project && categories.length > 0 && <div className="catalog-categories" aria-label={t("Project categories","项目分类")}>
      {[["",t("All","全部")],...categories].map(([key,label])=><button key={key}
        type="button" aria-pressed={(filters.category ?? "")===key} onClick={()=>update({ ...filters,category:key },1)}>{label}</button>)}
    </div>}
    <div className="catalog">
    <aside className="catalog-controls" aria-label={t('Filters','筛选')}>
      <label>{t('Search','搜索')}<input ref={searchInput} type="search" maxLength={160} value={filters.query ?? ''} onChange={event=>update({ ...filters,query:event.target.value },1)} /></label>
      {!project && select('category',t('Category','分类'),categories)}
      {select('tag',t('Tag','标签'),activeChoices(view.taxonomies.tags,(item,id)=>item.tags.includes(id)))}
      {project ? <>
        {select('maturity',t('Maturity','成熟度'),properties(view.catalog.map(item=>item.maturity)))}
        {select('license',t('License','许可'),properties(view.catalog.map(item=>item.license)))}
      </> : select('series',t('Series','专题'),activeChoices(view.taxonomies.series,(item,id)=>item.series===id))}
      {keys.some(key=>filters[key]) && <button onClick={()=>{update({},1);searchInput.current?.focus()}}>{t('Clear filters','清除筛选')}</button>}
      <noscript><p>{t('Search and filters require JavaScript. All entries are listed.','搜索与筛选需要 JavaScript。以下列出全部条目。')}</p></noscript>
    </aside>
    <section aria-labelledby="catalog-results">
      <h2 id="catalog-results" ref={resultHeading} tabIndex={-1}>{t('Results','结果')}</h2>
      {unavailable && query && <p>{t('Full-text index unavailable. Showing title and summary matches.','全文索引不可用，目前按标题和摘要匹配。')}</p>}
      {pendingSearch && <p role="status">{t('Loading the local search index…','正在加载本地索引…')}</p>}
      {visible.length ? <div className="item-grid catalog-rows">{visible.map(item=>
        <ItemCard key={item.path} item={item} label={project ? t('Explore project','项目详情') : t('Read article','阅读文章')} category={category(item.category)} row facts={project ? [item.maturity,item.license].filter(Boolean).map(value=>factLabel(value!,zh)).join(" · ") : item.date} />)}</div> :
        <p className="empty-results" role="status">{t('No matching entries.','没有符合条件的条目。')}</p>}
      {hydrated && totalPages > 1 && <nav className="pagination" aria-label={t('Pagination','分页')}>
        <button disabled={activePage===1} onClick={()=>update(filters,activePage-1,true)}>{t('Previous','上一页')}</button>
        <span role="status" aria-atomic="true">{t('Page','页码')} {activePage} / {totalPages}</span>
        <button disabled={activePage===totalPages} onClick={()=>update(filters,activePage+1,true)}>{t('Next','下一页')}</button>
      </nav>}
    </section>
    </div>
  </>
}
