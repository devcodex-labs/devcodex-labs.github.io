import { validate } from 'schema-dsl/pure'

const text = { type: 'string', minLength: 1 }
const id = { ...text, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' }
const locale = { enum: ['en', 'zh-CN'] }
const list = (items, minItems = 0) => ({ type: 'array', items, minItems, uniqueItems: true })
const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false })
const localized = obj({ en: text, 'zh-CN': text })
const url = { ...text, pattern: '^https://[^\\s]+$' }
const flags = { type: 'boolean' }
const integer = { type: 'integer', minimum: 0 }
const optionalDate = { ...text, pattern: '^\\d{4}-\\d{2}-\\d{2}$' }
const year = { type: 'integer', minimum: 1000, maximum: 9999 }
const storyEntry = obj({ title: localized, body: localized })
const story = obj({
  displayName: text,
  milestones: list(obj({ year, label: localized, target: { enum: ['career','story','experiments','framework','ai-2026'] } }), 5),
  selected: list(obj({ project: id, summary: localized }), 1),
  journey: list(localized, 2), question: localized, feature: localized, lead: localized,
  focus: list(localized, 2), servicesIntro: localized, timelineIntro: localized,
  timeline: list(obj({ project: id, date: localized, body: localized }), 1),
  tracks: list(obj({ period: text, personal: storyEntry, career: storyEntry }), 1),
  records: list(obj({ title: localized, note: localized, body: localized, link: localized, url }), 1),
  experiments: list(obj({ id: { enum: ['train-your-own-voice','fooocus'] }, title: localized, steps: list(localized, 1), body: localized }), 1),
})
const portfolioFields = {
  visibility: { enum: ['review','public'] },
  headline: localized,
  profile: localized,
  highlights: list(obj({ value: localized, label: localized }), 1),
  experience: list(obj({ id, start: year, end: { anyOf: [year, { type: 'null' }] },
    role: localized, context: localized, responsibility: localized, decision: localized, impact: localized }), 1),
  expertise: list(obj({ id, title: localized, approach: localized, projects: list(id), cases: list(id) }), 1),
  cases: list(obj({ id, title: localized, problem: localized, responsibility: localized, decision: localized, impact: localized }), 1),
  work: list(obj({
    project: id, role: localized, tradeoff: localized,
    evidence: list(obj({ kind: { enum: ['implementation', 'contribution', 'release'] }, label: localized, url }), 1),
  }), 1),
  principles: list(obj({ id, title: localized, description: localized }), 1),
}
const portfolio = obj({ ...portfolioFields, story }, Object.keys(portfolioFields))

export const contracts = {
  site: obj({
    name: text, origin: { const: 'https://devcodex-labs.github.io' }, defaultLocale: { const: 'en' }, summary: localized,
  }),
  founder: obj({
    id, name: text, github: { ...text, pattern: '^[A-Za-z0-9-]+$' }, summary: localized,
    links: list(url), projects: list(id), avatar: text, portfolio,
  }, ['id', 'name', 'github', 'summary']),
  founderPublication: obj({
    founder: id, approvedOn: optionalDate, portfolioSHA256: { ...text, pattern: '^[a-f0-9]{64}$' },
  }),
  taxonomies: obj({
    categories: list(obj({ id, title: localized })), tags: list(obj({ id, title: localized })),
    series: list(obj({ id, title: localized })),
  }),
  project: obj({
    id, slug: id, name: text, category: id, visibility: { enum: ['public', 'review'] },
    maturity: { enum: ['released', 'preview', 'in-development', 'planned', 'experimental', 'archived'] },
    license: obj({ kind: { enum: ['open-source', 'proprietary', 'unknown', 'source-available'] }, spdx: text }, ['kind']),
    distribution: { enum: ['public-package', 'source', 'internal', 'unavailable'] },
    repository: { ...text, pattern: '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' },
    links: obj({ repository: url, docs: url }, ['repository']),
    package: obj({ registry: { const: 'npm' }, name: text }),
    featured: flags, order: integer, tags: list(id), locales: list(locale, 1), sources: list(url, 1),
  }, ['id', 'slug', 'name', 'category', 'visibility', 'maturity', 'license', 'distribution', 'repository',
    'links', 'featured', 'order', 'tags', 'locales', 'sources']),
  post: obj({
    id, slug: id, lang: locale, title: text, summary: text, status: { enum: ['published', 'review', 'draft'] },
    publishedAt: { anyOf: [optionalDate, { type: 'null' }] }, updatedAt: { anyOf: [optionalDate, { type: 'null' }] },
    author: id, category: id, tags: list(id), series: id, seriesOrder: integer, projects: list(id),
    translationOf: { anyOf: [obj({ id, lang: locale }), { type: 'null' }] }, featured: flags,
    seo: obj({ title: text, description: text }),
  }, ['id', 'slug', 'lang', 'title', 'summary', 'status', 'publishedAt', 'author', 'category', 'tags', 'projects', 'featured']),
  relations: list(obj({ from: id, to: id, kind: { enum: ['dependency', 'integration', 'conceptual'] },
    summary: localized, sources: list(url, 1) })),
  redirects: list(obj({ from: text, to: text })),
  metadata: obj({
    syncedAt: text,
    repositories: list(obj({ id, repository: text, url, archived: flags,
      stars: integer, license: { anyOf: [text, { type: 'null' }] },
      updatedAt: text, release: { anyOf: [obj({ tag: text, url, publishedAt: text }), { type: 'null' }] },
    })),
  }),
}

export function checked(kind, value, file) {
  const result = validate(contracts[kind], value)
  if (!result.valid) throw new Error(file + ': ' + JSON.stringify(result.errors))
  const checkUrls = (urls, field) => urls.forEach((link,index) => {
    const parsed = URL.parse(link)
    if (!parsed || parsed.protocol !== 'https:' || parsed.username || parsed.password || link.includes('\\')) {
      throw new Error(file + ': invalid HTTPS URL in ' + field + '[' + index + ']')
    }
  })
  if (kind === 'founder') {
    checkUrls(value.links ?? [], 'links')
    value.portfolio?.work.forEach((work,index) => {
      checkUrls(work.evidence.map(source => source.url), 'portfolio.work[' + index + '].evidence')
    })
  }
  if (kind === 'project') {
    checkUrls(Object.values(value.links), 'links')
    checkUrls(value.sources, 'sources')
  }
  if (kind === 'relations') value.forEach((row,index)=>checkUrls(row.sources, 'relations[' + index + '].sources'))
  return value
}

export function checkRepository(name, url) {
  if (name.split('/').some(segment => ['.','..'].includes(segment)) ||
      url.replace(/\/$/,'').toLowerCase() !== ('https://github.com/' + name).toLowerCase()) {
    throw new Error('Repository URL does not match its configured name: ' + name)
  }
}

function checkInstant(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value) || !Number.isFinite(Date.parse(value)) ||
      new Date(value).toISOString().replace('.000Z','Z') !== value.replace('.000Z','Z')) {
    throw new Error('Invalid metadata timestamp: ' + value)
  }
}

export function checkedMetadata(value, source) {
  const snapshot = checked('metadata',value,source)
  checkInstant(snapshot.syncedAt)
  for (const row of snapshot.repositories) {
    checkRepository(row.repository,row.url)
    checkInstant(row.updatedAt)
    if (row.release) {
      const prefix = new URL(row.url).pathname.replace(/\/$/,'') + '/releases/tag/'
      const release = new URL(row.release.url)
      if (release.origin !== 'https://github.com' || release.username || release.password ||
          !release.pathname.toLowerCase().startsWith(prefix.toLowerCase()) || release.search || release.hash ||
          decodeURIComponent(release.pathname.slice(prefix.length)) !== row.release.tag) {
        throw new Error('Release URL does not match its repository and tag: ' + row.repository)
      }
      checkInstant(row.release.publishedAt)
    }
  }
  return snapshot
}
