import type { SearchEntry } from '../frontend/features/search.js'

export type Locale = 'en-US' | 'zh-CN'
export interface CatalogItem extends SearchEntry {
  kind: 'project' | 'post'
  featured: boolean
  id?: string
  seriesOrder?: number
}
export interface ProjectFacts {
  id: string
  name: string
  repository: string
  links: { repository: string; docs?: string }
  sources: string[]
  maturity: string
  license: { kind: string; spdx?: string }
  distribution: string
}
export interface PostFacts {
  id: string
  lang: string
  author: string
  publishedAt: string | null
  updatedAt?: string | null
  status: 'published' | 'review' | 'draft'
  projects: string[]
  seriesOrder?: number
  series?: string
}
export interface Founder {
  id: string
  name: string
  github: string
  avatar?: string
  links?: string[]
  projects?: string[]
  summary: Record<string,string>
}
export interface Taxon { id: string; title: Record<string,string> }
export interface Relation {
  from: string
  to: string
  kind: string
  summary: Record<string,string>
  sources: string[]
}
export interface SiteView {
  name: string
  catalog: CatalogItem[]
  taxonomies: { categories: Taxon[]; tags: Taxon[]; series: Taxon[] }
  founder?: Founder
  project?: ProjectFacts
  post?: PostFacts
  relations?: Relation[]
  documents?: ProjectFacts[]
  review: boolean
}
export interface SitePage {
  locale: Locale
  title: string
  description: string
  path?: string
  kind?: string
  id?: string
  alternate?: string
  seoTitle?: string
  summary?: string
  view?: SiteView
  document?: {
    html: string
    leadHtml?: string
    urls?: { url: string; image: boolean }[]
    text: string
    headings: { id: string; title: string; level: number }[]
    minutes: number
  }
}

export const publicOrigin = 'https://devcodex-labs.github.io'
