export type Locale = 'en-US' | 'zh-CN'

export interface SitePage {
  locale: Locale
  title: string
  description: string
  path?: string
  kind?: string
  id?: string
  alternate?: string
  seoTitle?: string
  document?: {
    html: string
    text: string
    headings: { id: string; title: string; level: number }[]
    minutes: number
  }
}

export const publicOrigin = 'https://devcodex-labs.github.io'
