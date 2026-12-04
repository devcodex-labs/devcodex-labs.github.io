export type Locale = 'en-US' | 'zh-CN'

export interface SitePage {
  locale: Locale
  title: string
  description: string
  alternate?: string
}

export const publicOrigin = 'https://devcodex-labs.github.io'
