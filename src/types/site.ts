import type { SearchEntry } from '../frontend/features/search.js'

export type Locale = 'en-US' | 'zh-CN'
export interface CatalogItem extends SearchEntry {
  topics?: string[]
  minutes?: number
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
  byline: { name: string; type: 'Person' | 'Organization'; url: string }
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
type Bilingual = Record<'en' | 'zh-CN', string>
type StoryEntry = { title: Bilingual; body: Bilingual }
export interface FounderStory {
  displayName: string
  milestones: { year: number; label: Bilingual; target: 'career' | 'story' | 'experiments' | 'framework' | 'ai-2026' }[]
  selected: { project: string; summary: Bilingual }[]
  journey: Bilingual[]
  question: Bilingual
  feature: Bilingual
  lead: Bilingual
  focus: Bilingual[]
  servicesIntro: Bilingual
  experiments: { id: 'train-your-own-voice' | 'fooocus'; title: Bilingual; steps: Bilingual[]; body: Bilingual }[]
  timelineIntro: Bilingual
  timeline: { project: string; date: Bilingual; body: Bilingual }[]
  tracks: { period: string; personal: StoryEntry; career: StoryEntry }[]
  records: { title: Bilingual; note: Bilingual; body: Bilingual; link: Bilingual; url: string }[]
}
export interface Portfolio {
  story?: FounderStory
  visibility: 'review' | 'public'
  headline: Bilingual
  profile: Bilingual
  highlights: { value: Bilingual; label: Bilingual }[]
  experience: {
    id: string; start: number; end: number | null; role: Bilingual; context: Bilingual
    responsibility: Bilingual; decision: Bilingual; impact: Bilingual
  }[]
  expertise: { id: string; title: Bilingual; approach: Bilingual; projects: string[]; cases: string[] }[]
  cases: { id: string; title: Bilingual; problem: Bilingual; responsibility: Bilingual; decision: Bilingual; impact: Bilingual }[]
  work: {
    project: string; role: Bilingual; tradeoff: Bilingual
    evidence: { kind: 'implementation' | 'contribution' | 'release'; label: Bilingual; url: string }[]
  }[]
  principles: { id: string; title: Bilingual; description: Bilingual }[]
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
  portfolio?: Portfolio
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
