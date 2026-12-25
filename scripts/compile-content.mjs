import { lstat, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createHash, randomUUID } from 'node:crypto'
import { checked, checkedMetadata, checkRepository } from './content-contracts.mjs'
import { frontMatter, markdown } from './content-markdown.mjs'
import { protectedPrefixes, validateOutputPaths } from './output-paths.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
export const manifestFile = resolve(process.env.DEVCODEX_MANIFEST ?? join(root, '.site-content/manifest.json'))
const languages = ['en', 'zh-CN']
const localized = (lang, en, zh) => lang === 'en' ? en : zh
const pagePath = (lang, path) => localized(lang, path, '/zh' + path)
const outputFile = path => path.slice(1) + 'index.html'
const fail = message => { throw new Error(message) }
const editorialId = 'devcodex-labs'

async function info(path) {
  return lstat(path).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
}

async function read(path) {
  if (!(await info(path))?.isFile()) fail('Expected a regular file: ' + path)
  return readFile(path, 'utf8')
}

async function folders(root) {
  const stat = await info(root)
  if (!stat) return []
  if (!stat.isDirectory()) fail('Expected a regular directory: ' + root)
  const dirs = await readdir(root, { withFileTypes: true })
  return dirs.filter(entry => !(entry.isFile() && entry.name === 'README.md')).map(entry => {
    if (!entry.isDirectory() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)) fail('Invalid content folder: ' + entry.name)
    return entry.name
  }).sort()
}

function unique(values, label) {
  const set = new Set(values)
  if (set.size !== values.length) fail('Duplicate ' + label)
  return set
}

function requireRef(keys, id, label) {
  if (!keys.has(id)) fail('Unknown ' + label + ': ' + id)
}

function checkPortfolio(portfolio, projects) {
  for (const section of ['experience', 'expertise', 'cases', 'principles']) {
    unique(portfolio[section].map(entry => entry.id), 'portfolio ' + section + ' ID')
  }
  const caseIds = new Set(portfolio.cases.map(entry => entry.id))
  const bilingualProjects = new Map(projects.filter(project => languages.every(lang => project.locales.includes(lang)))
    .map(project => [project.id, project]))
  for (const [index, entry] of portfolio.experience.entries()) {
    if ((entry.end === null && index !== 0) || (entry.end !== null && entry.end < entry.start) ||
        (index > 0 && entry.start >= portfolio.experience[index - 1].start)) {
      fail('Invalid portfolio experience dates: ' + entry.id)
    }
  }
  if (portfolio.story) {
    unique(portfolio.story.experiments.map(row => row.id), 'experiment ID')
    unique(portfolio.story.milestones.map(row => row.year), 'milestone year')
    unique(portfolio.story.selected.map(row => row.project), 'featured project')
    for (const row of portfolio.story.selected) requireRef(bilingualProjects, row.project, 'portfolio bilingual project')
    unique(portfolio.story.timeline.map(row => row.project), 'timeline project')
    unique(portfolio.story.tracks.map(row => row.period), 'career period')
    unique(portfolio.story.records.map(row => row.url), 'community record')
    for (const row of portfolio.story.timeline) requireRef(bilingualProjects, row.project, 'portfolio bilingual project')
    requireRef(bilingualProjects, 'flowkit', 'portfolio bilingual project')
  }
  for (const entry of portfolio.expertise) {
    if (!entry.projects.length && !entry.cases.length) fail('Portfolio expertise requires a project or case: ' + entry.id)
    for (const project of entry.projects) requireRef(bilingualProjects, project, 'portfolio bilingual project')
    for (const id of entry.cases) requireRef(caseIds, id, 'portfolio case')
  }
  unique(portfolio.work.map(entry => entry.project), 'portfolio work project')
  for (const work of portfolio.work) {
    requireRef(bilingualProjects, work.project, 'portfolio bilingual project')
    const repository = bilingualProjects.get(work.project).repository
    unique(work.evidence.map(entry => entry.url), 'portfolio evidence URL')
    for (const entry of work.evidence) {
      const link = new URL(entry.url)
      const prefix = '/' + repository + '/'
      const path = link.pathname.slice(prefix.length)
      const allowed = {
        implementation: /^blob\/[a-f0-9]{40}\/[A-Za-z0-9_.\/-]+$/,
        contribution: /^commit\/[a-f0-9]{40}$/,
        release: /^releases\/tag\/[A-Za-z0-9][A-Za-z0-9_.-]*$/,
      }
      if (link.origin !== 'https://github.com' || !link.pathname.toLowerCase().startsWith(prefix.toLowerCase()) ||
          link.search || link.hash || !allowed[entry.kind].test(path)) fail('Invalid portfolio evidence for ' + work.project)
    }
  }
}

function checkDates(post) {
  for (const value of [post.publishedAt, post.updatedAt].filter(value => value != null)) {
    const parsed = new Date(value + 'T00:00:00Z')
    if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0,10) !== value) fail('Invalid date: ' + value)
  }
  if (post.status === 'published' && !post.publishedAt) fail('Published post requires a date: ' + post.id)
  if (post.updatedAt && (!post.publishedAt || post.updatedAt < post.publishedAt)) fail('Invalid update date: ' + post.id)
}

export async function compileContent({ content = join(root,'content'), assetsRoot = join(root,'assets/content'), review = false } = {}) {
  if (!(await info(content))?.isDirectory()) fail('Content root must be a regular directory')
  const approved = new Set(['README.md','site.json','founder.json','founder-publication.json','taxonomies.json','projects','posts',
    'relations.json','redirects.json','snapshots'])
  for (const name of await readdir(content)) {
    if (!approved.has(name)) fail('Unexpected content entry: ' + name)
  }
  const snapshots = join(content,'snapshots')
  const snapshotInfo = await info(snapshots)
  if (snapshotInfo && (!snapshotInfo.isDirectory() ||
      (await readdir(snapshots)).some(name => name !== 'github-public.json'))) fail('Invalid snapshots directory')
  const json = async (file, kind, optional) => {
    const path = join(content,file)
    if (optional !== undefined && !(await info(path))) return optional
    const data = JSON.parse(await read(path))
    return kind === 'metadata' ? checkedMetadata(data,file) : checked(kind,data,file)
  }
  const site = await json('site.json','site')
  const founder = await json('founder.json','founder',null)
  const approval = await json('founder-publication.json','founderPublication',null)
  if (founder?.id === editorialId) fail('Founder ID is reserved for the editorial byline')
  if (founder?.portfolio?.visibility === 'review' && review !== true) fail('Founder portfolio requires private review mode')
  if (founder?.portfolio?.visibility === 'public') {
    const digest = createHash('sha256').update(JSON.stringify(founder.portfolio)).digest('hex')
    if (approval?.founder !== founder.id || approval.portfolioSHA256 !== digest) {
      fail('Public founder portfolio requires approval bound to its exact content')
    }
    checkDates({ publishedAt: approval.approvedOn })
  } else if (approval) {
    fail('Founder publication record requires a public portfolio')
  }
  const taxonomies = await json('taxonomies.json','taxonomies',{ categories: [], tags: [], series: [] })
  const categories = unique(taxonomies.categories.map(row => row.id),'category')
  const tags = unique(taxonomies.tags.map(row => row.id),'tag')
  const series = unique(taxonomies.series.map(row => row.id),'series')
  const refs = item => {
    requireRef(categories, item.category, 'category')
    for (const tag of item.tags) requireRef(tags, tag, 'tag')
  }
  const projects = [], posts = []
  for (const folder of await folders(join(content,'projects'))) {
    const project = await json('projects/' + folder + '/project.json','project')
    if (project.slug !== folder || (!review && project.visibility !== 'public')) fail('Unexpected project slug or visibility: ' + folder)
    checkRepository(project.repository,project.links.repository)
    refs(project)
    const expected = new Set(['project.json',...project.locales.map(lang => lang + '.md')])
    if ((await readdir(join(content,'projects',folder))).some(name => !expected.has(name))) fail('Unapproved project file: ' + folder)
    const translations = {}
    for (const lang of project.locales) {
      const path = join(content,'projects',folder,lang+'.md')
      translations[lang] = await markdown(await read(path),path,{ project: true })
    }
    projects.push({ ...project, translations })
  }
  const projectIds = unique(projects.map(project => project.id),'project ID')
  for (const project of founder?.projects ?? []) requireRef(projectIds, project, 'founder project')
  if (founder?.portfolio) checkPortfolio(founder.portfolio, projects)
  for (const folder of await folders(join(content,'posts'))) {
    const versions = await readdir(join(content,'posts',folder))
    if (!versions.length || versions.some(file => !languages.some(lang => file === lang + '.md'))) fail('Unexpected post file: ' + folder)
    for (const file of versions.sort()) {
      const path = join(content,'posts',folder,file)
      const { data, body } = frontMatter(await read(path),path)
      const post = checked('post',data,path)
      if (post.id !== folder || file !== post.lang+'.md' || (!review && post.status !== 'published')) {
        fail('Unexpected post identity, locale or publication status: ' + path)
      }
      checkDates(post)
      refs(post)
      if (post.author !== founder?.id && post.author !== editorialId) fail('Unknown post author: ' + post.author)
      if ((post.series == null) !== (post.seriesOrder == null)) fail('Series requires an order: ' + post.id)
      if (post.series) requireRef(series,post.series,'series')
      for (const id of post.projects) requireRef(projectIds,id,'post project')
      posts.push({ ...post, document: await markdown(body,path) })
    }
  }
  const postKeys = unique(posts.map(post => post.id + ':' + post.lang),'post ID/locale')
  unique(posts.map(post => post.slug + ':' + post.lang),'post slug/locale')
  unique(posts.filter(post => post.series).map(post => post.lang + ':' + post.series + ':' + post.seriesOrder),'series order')
  for (const post of posts) {
    const ref = post.translationOf
    if (!ref) continue
    requireRef(postKeys,ref.id + ':' + ref.lang,'translation')
    if (ref.id !== post.id || ref.lang === post.lang || posts.find(row => row.id === ref.id && row.lang === ref.lang)?.translationOf) {
      fail('Invalid translation reference: ' + post.id)
    }
  }
  const relations = await json('relations.json','relations',[])
  unique(relations.map(edge => [edge.from,edge.to,edge.kind].join(':')),'relationship')
  for (const edge of relations) {
    requireRef(projectIds,edge.from,'relationship origin')
    requireRef(projectIds,edge.to,'relationship target')
    if (edge.from === edge.to) fail('Self relationship: ' + edge.from)
  }
  const github = await json('snapshots/github-public.json','metadata',null)
  if (github) {
    unique(github.repositories.map(row => row.id),'metadata project')
    for (const row of github.repositories) {
      if (!projects.some(project => project.id === row.id && project.repository === row.repository && project.visibility === 'public')) {
        fail('Unapproved metadata project: ' + row.id)
      }
    }
  }

  const pages = []
  for (const lang of languages) {
    const alt = localized(lang,'zh-CN','en')
    const add = (kind, path, title, description, data = {}, counterpart = path) => {
      pages.push({ kind, path: pagePath(lang,path), locale: localized(lang,'en-US','zh-CN'),
        title, description, ...data, ...(counterpart ? { alternate: pagePath(alt,counterpart) } : {}) })
    }
    add('home','/',localized(lang,'Hi, I’m Rocky.','你好，我是 Rocky。'),site.summary[lang],{ seoTitle: site.name })
    for (const [kind,url,en,zh] of [
      ['projects','/projects/','Projects','项目'], ['blog','/blog/','Articles','文章'],
      ['ecosystem','/ecosystem/','Ecosystem','生态'], ['about','/about/','About me','关于我'],
      ['docs','/docs/','Documentation','文档'],
    ]) {
      const profile = kind === 'about' && founder?.portfolio
      if (profile) {
        add(kind,url,profile.story?.displayName ?? localized(lang,en,zh),profile.headline[lang],{ seoTitle: (profile.story?.displayName ?? founder.name) + (profile.story ? localized(lang,' · Open source and career',' · 开源与职业经历') : localized(lang,' · Career and technical portfolio',' · 职业履历与技术作品')) })
      } else {
        add(kind,url,localized(lang,en,zh),site.summary[lang])
      }
    }
    for (const project of projects.filter(row => row.locales.includes(lang))) {
      const url = '/projects/' + project.slug + '/'
      const doc = project.translations[lang]
      add('project',url,project.name,doc.projectSummary || project.name,{ id: project.id, document: doc },
        project.locales.includes(alt) ? url : null)
    }
    for (const post of posts.filter(row => row.lang === lang)) {
      const other = posts.find(row => row.id === post.id && row.lang === alt)
      add('post','/blog/' + post.slug + '/',post.title,post.seo?.description ?? post.summary,
        { id: post.id, document: post.document, summary: post.summary, seoTitle: post.seo?.title },
        other ? '/blog/' + other.slug + '/' : null)
    }
    for (const [type,items] of [['category',taxonomies.categories],['tag',taxonomies.tags],['series',taxonomies.series]]) {
      for (const item of items) add(type,'/blog/' + type + '/' + item.id + '/',item.title[lang],site.summary[lang],{ id: item.id })
    }
  }
  unique(pages.map(page => page.path),'route')
  const redirects = await json('redirects.json','redirects',[])
  const routes = new Map(pages.map(page => [page.path,page]))
  for (const redirect of redirects) {
    if (!/^\/[a-z0-9][a-z0-9/-]*\/$/.test(redirect.from)) fail('Invalid redirect path: ' + redirect.from)
    requireRef(routes,redirect.to,'redirect destination')
  }
  const assets = new Set()
  async function asset(url) {
    if (!url.startsWith('/assets/content/')) fail('Expected canonical content asset path: ' + url)
    const file = url.slice(1)
    validateOutputPaths([file])
    if (!/^assets\/content\/[a-z0-9/_.-]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(file)) fail('Unsupported content asset: ' + url)
    let source = assetsRoot
    for (const segment of file.split('/').slice(2)) {
      if (!(await info(source))?.isDirectory()) fail('Unsafe asset directory: ' + source)
      source = join(source,segment)
    }
    if (!(await info(source))?.isFile()) fail('Missing regular asset: ' + url)
    assets.add(file)
  }
  if (founder?.avatar) await asset(founder.avatar)
  const protectedPaths = new Set(protectedPrefixes.map(name => name.toLowerCase()))
  for (const page of pages) {
    for (const { url, image } of page.document?.urls ?? []) {
      const link = new URL(url,site.origin + page.path)
      if (link.origin !== site.origin) continue
      if (image || link.pathname.startsWith('/assets/content/')) {
        await asset(link.pathname)
      } else if (!protectedPaths.has(link.pathname.split('/')[1].toLowerCase())) {
        const target = routes.get(link.pathname)
        const anchor = link.hash ? decodeURIComponent(link.hash.slice(1)) : ''
        if (!target || (anchor && !target.document?.anchors.includes(anchor))) fail('Broken content link: ' + page.path + ' -> ' + url)
      }
    }
  }
  validateOutputPaths([...pages.map(page => outputFile(page.path)),
    ...redirects.map(redirect => outputFile(redirect.from)), ...assets, '404.html', '.nojekyll'])
  const search = Object.fromEntries(languages.map(lang => [
    lang, pages.filter(page => page.locale === localized(lang,'en-US','zh-CN') && ['project','post'].includes(page.kind)).map(page => {
      const row = page.kind === 'project' ? projects.find(row => row.id === page.id) : posts.find(row => row.id === page.id && row.lang === lang)
      return { id: row.id, path: page.path, kind: page.kind, title: page.title, summary: page.summary ?? page.description, text: page.document.text,
        taxonomyNames: [taxonomies.categories.find(taxon=>taxon.id===row.category)?.title[lang],
          ...row.tags.map(tag=>taxonomies.tags.find(taxon=>taxon.id===tag)?.title[lang])].filter(Boolean),
        category: row.category, tags: row.tags, series: row.series, maturity: row.maturity, license: row.license?.kind,
        date: row.publishedAt, order: row.order, seriesOrder: row.seriesOrder, featured: row.featured }
    }),
  ]))
  return { schemaVersion: 1, review, site, founder, taxonomies, projects, posts, relations, redirects, github,
    assets: [...assets].sort(), pages, search }
}

export async function writeManifest(output, manifest) {
  await mkdir(dirname(output), { recursive: true })
  const temp = output + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temp, JSON.stringify(manifest,null,2) + '\n', { flag: 'wx' })
    await rename(temp,output)
  } finally {
    await rm(temp,{ force: true })
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const manifest = await compileContent()
  await writeManifest(manifestFile,manifest)
  console.log('Content routes=%d projects=%d posts=%d assets=%d',manifest.pages.length,manifest.projects.length,manifest.posts.length,manifest.assets.length)
}
