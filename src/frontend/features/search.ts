export interface SearchEntry {
  path: string
  title: string
  summary: string
  text: string
  category: string
  taxonomyNames?: string[]
  tags: string[]
  series?: string
  maturity?: string
  license?: string
  date?: string
  order?: number
}

export interface SearchFilters {
  group?: string
  scope?: string
  topic?: string
  month?: string
  query?: string
  category?: string
  tag?: string
  series?: string
  maturity?: string
  license?: string
}

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase()
}

export function searchContent<T extends SearchEntry>(entries: readonly T[], filters: SearchFilters = {}) {
  const terms = normalize(filters.query ?? '').trim().split(/\s+/).filter(Boolean)
  return entries.flatMap(entry => {
    if (filters.month && entry.date?.slice(0,7)!==filters.month) return []
    if ((filters.category && entry.category !== filters.category) ||
        (filters.tag && !entry.tags.includes(filters.tag)) ||
        (filters.series && entry.series !== filters.series) ||
        (filters.maturity && entry.maturity !== filters.maturity) ||
        (filters.license && entry.license !== filters.license)) return []
    const fields = [entry.title, [entry.category, ...entry.tags, ...(entry.taxonomyNames ?? [])].join(' '), entry.summary, entry.text].map(normalize)
    const ranks = terms.map(term => fields.findIndex(field => field.includes(term)))
    if (ranks.includes(-1)) return []
    return [{ entry, score: ranks.reduce((sum, rank) => sum + [16,8,4,1][rank]!, 0) }]
  }).sort((a,b) => b.score - a.score ||
    (a.entry.order ?? Infinity) - (b.entry.order ?? Infinity) ||
    (a.entry.date === b.entry.date ? 0 : (a.entry.date ?? '') < (b.entry.date ?? '') ? 1 : -1) ||
    (a.entry.path < b.entry.path ? -1 : 1)).map(row => row.entry)
}
