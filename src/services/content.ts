import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { CatalogItem, Founder, Portfolio, PostFacts, ProjectFacts, Relation, SitePage, SiteView } from '../types/site.js'

const groups: Record<string,string[]> = {
  node:['vextjs','nacos','opentelemetry','schema-dsl','route-core','cachehub','response-cache-kit','flex-rate-limit','ssekify','permission-core','monsqlize'],
  database:['monsqlize'],
  ai:['codex-bridge','devcodex','task-lifecycle','intent-runtime','capability-graph','extraction-runtime','agent-runtime','flowkit','runtime-memory','knowkit']
}
export function articleTopics(ids:string[]) {
  return Object.keys(groups).filter(key=>ids.some(id=>groups[key]!.includes(id)))
}

interface Manifest {
  schemaVersion: number
  review: boolean
  pages: (SitePage & { path: string })[]
  search: Record<string,CatalogItem[]>
  site: { name: string; origin: string }
  taxonomies: SiteView['taxonomies']
  projects: ProjectFacts[]
  posts: Omit<PostFacts, 'byline'>[]
  relations: Relation[]
  founder?: Founder & { portfolio?: Portfolio }
}

export default class ContentService {
  #manifest: Manifest
  #pages: ReadonlyMap<string, SitePage>

  constructor() {
    const path = resolve(process.env.DEVCODEX_MANIFEST ?? '.site-content/manifest.json')
    const manifest = JSON.parse(readFileSync(path, 'utf8')) as Manifest
    if (manifest.schemaVersion !== 1) throw new Error('Unsupported content manifest')
    this.#manifest = manifest
    this.#pages = new Map(manifest.pages.map(page => [page.path, page]))
  }

  page(path: string): SitePage | undefined {
    const page = this.#pages.get(path)
    if (!page) return undefined
    const { site, search, taxonomies, founder, projects, posts, relations, review } = this.#manifest
    const { portfolio, ...founderInfo } = founder ?? {}
    const lang = page.locale === 'en-US' ? 'en' : 'zh-CN'
    const kind = page.kind
    const topicMap = new Map(posts.filter(p => p.lang === lang).map(p => [p.id,articleTopics(p.projects ?? [])]))
    const minutes = new Map(this.#manifest.pages.filter(p=>p.kind==="post" && p.locale===page.locale).map(p=>[p.id,p.document?.minutes]))
    const catalog = (search[lang] ?? []).filter(item => {
      if (kind === 'projects') return item.kind === 'project'
      if (kind === 'blog') return item.kind === 'post'
      if (kind === 'category') return item.kind === 'post' && item.category === page.id
      if (kind === 'tag') return item.kind === 'post' && item.tags.includes(page.id ?? '')
      if (kind === 'series') return item.kind === 'post' && item.series === page.id
      return true
    }).map(item => ({ ...item, text: '', ...(item.kind==='post' && { minutes:minutes.get(item.id), topics:topicMap.get(item.id??'') }) }))
    const project = kind === 'project' ? projects.find(item => item.id === page.id) : undefined
    const post = kind === 'post' ? posts.find(item => item.id === page.id && item.lang === lang) : undefined
    const byline = post?.author === founder?.id && founder
      ? { name: founder.name, type: 'Person' as const, url: 'https://github.com/' + founder.github }
      : { name: site.name, type: 'Organization' as const, url: site.origin + '/' }
    return { ...page, view: {
      name: site.name, catalog, taxonomies, review, founder: founder ? founderInfo as Founder : founder,
      ...(kind === 'about' && portfolio?.visibility === (review ? 'review' : 'public') && { portfolio }),
      ...(project && { project: { id: project.id, name: project.name, repository: project.repository, links: project.links,
        sources: project.sources, maturity: project.maturity, license: project.license, distribution: project.distribution } }),
      ...(post && { post: { id: post.id, lang: post.lang, author: post.author, byline, publishedAt: post.publishedAt,
        updatedAt: post.updatedAt, status: post.status, projects: post.projects, series: post.series, seriesOrder: post.seriesOrder } }),
      ...((kind === 'ecosystem' || kind === 'project') && { relations: relations.filter(edge => !project || edge.from === project.id || edge.to === project.id) }),
      ...(kind === 'docs' && { documents: projects.map(item => ({
        id: item.id,name: item.name,repository: item.repository,links:item.links,sources: item.sources,
        maturity: item.maturity, license: item.license, distribution: item.distribution,
      })) }),
    } }
  }
}
