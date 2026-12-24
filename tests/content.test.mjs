import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { compileContent, writeManifest } from '../scripts/compile-content.mjs'
import { discovery, publicationMode } from '../scripts/discovery.mjs'
import { frontMatter, markdown } from '../scripts/content-markdown.mjs'
import { fetchPublicMetadata } from '../scripts/sync-github-content.mjs'
import { searchContent } from '../src/frontend/features/search.ts'
import { visibleHomeDemos } from '../src/frontend/features/home-demos.ts'
import ContentService from '../src/services/content.ts'

async function fixture(t) {
  const content = await mkdtemp(join(tmpdir(),'devcodex-content-'))
  t.after(() => rm(content,{ recursive: true, force: true }))
  const put = async (path,data) => {
    const destination = join(content,path)
    await mkdir(dirname(destination),{ recursive: true })
    await writeFile(destination,typeof data === 'string' ? data : JSON.stringify(data))
  }
  const summary = { en: 'Synthetic engineering fixture', 'zh-CN': '合成数据' }
  await put('site.json',{ name: 'Fixture', origin: 'https://devcodex-labs.github.io', defaultLocale: 'en', summary })
  await put('founder.json',{ id: 'fixture-author', name: 'Fixture Author', github: 'fixture', summary })
  await put('taxonomies.json',{ categories: [{ id:'engineering', title:summary }], tags:[{ id:'runtime',title:summary }],series:[] })
  await put('projects/fixture/project.json',{
    id:'fixture', slug:'fixture', name:'Fixture', visibility:'public', maturity:'preview',
    category:'engineering', tags:['runtime'], license:{ kind:'unknown' }, distribution:'source',
    repository:'example-org/fixture', links:{ repository:'https://github.com/example-org/fixture' },
    locales:['en'], order:1, featured:false, sources:['https://github.com/example-org/fixture'],
  })
  await put('projects/fixture/en.md','## Infrastructure\n\nSynthetic repository description.')
  function post(id, fields = {}, body = '## 请求生命周期\n\n无空格中文检索。') {
    const lang = fields.lang ?? 'zh-CN'
    const data = { id, slug:id, lang, title:'合成文章', summary:'预览示例', status:'published', publishedAt:'2026-01-10',
      author:'fixture-author', category:'engineering', tags:['runtime'], projects:['fixture'], featured:false, ...fields }
    return put('posts/'+id+'/'+lang+'.md','---\n'+Object.entries(data).map(([key,value])=>key+': '+JSON.stringify(value)).join('\n')+'\n---\n'+body)
  }
  return { content,put,post,build: (options={}) => compileContent({ content,...options }) }
}

test('home demonstrations require a catalog match and use its project name', () => {
  assert.deepEqual(visibleHomeDemos([]),[])
  assert.deepEqual(visibleHomeDemos([
    {id:'codex-bridge',title:'Bridge from catalog'},
    {id:'unknown',title:'Unrelated project'},
    {id:'vextjs',title:'VextJS from catalog'},
  ]),[
    {id:'vextjs',name:'VextJS from catalog'},
    {id:'codex-bridge',name:'Bridge from catalog'},
  ])
})

test('publish, translate, edit, remove and restore from source update the same inventory', async t => {
  const { content, post,build } = await fixture(t)
  assert.equal((await build()).posts.length,0)
  await post('fixture-article')
  let manifest = await build()
  assert.equal(manifest.posts.length,1)
  assert.equal(manifest.pages.find(page=>page.path==='/zh/blog/fixture-article/').alternate,undefined)
  assert.equal(searchContent(manifest.search['zh-CN'],{ query:'中文检索' })[0].path,'/zh/blog/fixture-article/')
  await post('fixture-article',{ lang:'en',slug:'translated-article',translationOf:{ id:'fixture-article',lang:'zh-CN' } },'## Runtime\n\nOffline search text.')
  manifest = await build()
  assert.equal(manifest.pages.find(page=>page.path==='/blog/translated-article/').alternate,'/zh/blog/fixture-article/')
  assert.equal(searchContent(manifest.search.en,{ query:'OFFLINE',tag:'runtime' })[0].path,'/blog/translated-article/')
  const path = join(content,'posts','fixture-article','zh-CN.md')
  const old = await readFile(path,'utf8')
  await post('fixture-article',{},'## 更新\n\n替换后的正文。')
  assert.equal(searchContent((await build()).search['zh-CN'],{ query:'中文检索' }).length,0)
  await rm(join(content,'posts','fixture-article'),{ recursive:true })
  assert.equal((await build()).posts.length,0)
  const target = join(content,'snapshot.json')
  await writeManifest(target,await build())
  assert.equal(JSON.parse(await readFile(target,'utf8')).search['zh-CN'].length,0)
  await rm(target)
  await mkdir(dirname(path),{recursive:true})
  await writeFile(path,old)
  assert.equal((await build()).posts.length,1)
})

test('project summaries use a complete prose paragraph and render a leading paragraph once', async t => {
  const { put,build } = await fixture(t)
  const leading = 'A complete design explanation with enough words to cross the former one hundred and fifty character limit without cutting the implementation summary in the middle of a word.'
  await put('projects/fixture/en.md',leading+'\n\n## Install\n\n```sh\nexample-install\n```')
  const manifest = await build()
  const page = manifest.pages.find(page=>page.path==='/projects/fixture/')
  assert.equal(page.description,leading)
  assert.equal(manifest.search.en.find(row=>row.id==='fixture').summary,leading)
  assert.equal(page.document.leadHtml,'<p>'+leading+'</p>')
  assert(!page.document.html.includes(leading))
  assert(page.document.html.includes('example-install'))
  assert(page.document.text.includes(leading))
  const zh = await markdown('## 设计\n\n说明边界与用途。\n\n```sh\nexample-install\n```','zh-CN.md',{ project:true })
  assert.equal(zh.projectSummary,'说明边界与用途。')
  assert.equal(zh.leadHtml,undefined)
  assert(zh.html.includes('说明边界与用途。'))
})
for (const [label, fields, pattern] of [
  ['unknown taxonomy',{ category:'unknown' },/Unknown category/],
  ['dangling translation',{ translationOf:{ id:'other',lang:'en' } },/Unknown translation/],
  ['invalid calendar date',{ publishedAt:'2026-02-30' },/Invalid date/],
  ['draft',{ status:'draft' },/publication status/],
  ['private fallback in public build',{ status:'review',publishedAt:null },/publication status/],
  ['encoded slug',{ slug:'%2e%2e' },/slug/],
]) {
  test('rejects ' + label, async t => {
    const { post,build } = await fixture(t)
    await post('bad',fields)
    await assert.rejects(build(),pattern)
  })
}
test('rejects duplicate locale slug, protected project redirects and broken links', async t => {
  const { post,put,build } = await fixture(t)
  await post('one',{ slug:'collision' })
  await post('two',{ slug:'collision' })
  await assert.rejects(build(),/Duplicate post slug/)
  await post('two',{ slug:'different' },'[missing](/missing/)')
  await assert.rejects(build(),/Broken content link/)
  await post('two',{ slug:'different' },'[missing](https://devcodex-labs.github.io/missing/)')
  await assert.rejects(build(),/Broken content link/)
  await post('two',{ slug:'different' },'[project docs](https://devcodex-labs.github.io/vextjs/)')
  assert.equal((await build()).posts.length,2)
  await post('two',{ slug:'different' })
  await put('redirects.json',[{ from:'/flowkit/',to:'/' }])
  await assert.rejects(build(),/Protected project path/)
})

test('private draft is explicit and public repository URLs must agree', async t => {
  const { post,put,build } = await fixture(t)
  await post('draft',{ status:'draft',publishedAt:null })
  assert.equal((await build({ review:true })).posts[0].status,'draft')
  const project = (await build({ review:true })).projects[0]
  delete project.translations
  await put('projects/fixture/project.json',{ ...project,links:{ repository:'https://github.com/example-org/elsewhere' } })
  await assert.rejects(build({ review:true }),/Repository URL/)
  await put('projects/fixture/project.json',project)
  await put('snapshots/github-public.json',{ syncedAt:'2026-01-01T00:00:00Z',repositories:[{
    id:'fixture',repository:project.repository,url:project.links.repository,archived:false,stars:0,license:null,
    updatedAt:'nonsense',release:null,
  }] })
  await assert.rejects(build({ review:true }),/metadata timestamp/)
})

test('discovery includes approved projects and published localized posts, never review material', async t => {
  const { post,put,build } = await fixture(t)
  await post('approved',{ lang:'en',title:'Approved & verified',summary:'Public summary.' })
  await put('taxonomies.json',{
    categories:[{id:'engineering',title:{en:'Engineering','zh-CN':'工程'}},{id:'private-category',title:{en:'Private category','zh-CN':'私有分类'}}],
    tags:[{id:'runtime',title:{en:'Runtime','zh-CN':'运行时'}},{id:'private-tag',title:{en:'Private tag','zh-CN':'私有标签'}}],
    series:[{id:'private-series',title:{en:'Private series','zh-CN':'私有专题'}}],
  })
  await post('private',{ status:'review',publishedAt:null,title:'Review marker private',
    category:'private-category',tags:['private-tag'],series:'private-series',seriesOrder:1 })
  const candidate=await build({review:true})
  const files=discovery(candidate)
  assert(files.get('rss.xml').includes('Approved &amp; verified'))
  assert(files.get('rss.xml').includes('/blog/approved/'))
  assert(!files.get('zh/rss.xml').includes('/blog/approved/'))
  assert(files.get('sitemap.xml').includes('/blog/approved/'))
  assert(![...files.values()].join('\n').includes('Review marker private'))
  assert(![...files.values()].join('\n').includes('/blog/private/'))
  assert(files.get('sitemap.xml').includes('/blog/tag/runtime/'))
  assert(!files.get('sitemap.xml').includes('/zh/blog/tag/runtime/'))
  for(const id of ['private-category','private-tag','private-series']) {
    assert(candidate.pages.some(page=>page.id===id),'private review still has the archive page')
    assert(!files.get('sitemap.xml').includes(id),'private-only archive hidden from discovery')
  }
  assert.equal(JSON.parse(files.get('site-data/projects.json'))[0].id,'fixture')
  assert.throws(()=>publicationMode(['--publication'],candidate),/approved public/)
  await post('private',{ status:'published',title:'Approved local fixture' })
  const publicManifest=await build()
  assert.equal(publicationMode([],publicManifest),false)
  assert.equal(publicationMode(['--publication'],publicManifest),true)
  assert(discovery(publicManifest,true).get('robots.txt').includes('Sitemap: https://devcodex-labs.github.io/sitemap.xml'))
})

test('content rejects gallery URL values that would fail or expose credentials in SSR', async t => {
  const { put,build } = await fixture(t)
  const founder = { id:'fixture-author',name:'Fixture',github:'fixture',summary:{ en:'Fixture','zh-CN':'测试' } }
  for (const link of ['https://example.org:bad','https://user:pass@example.org/']) {
    await put('founder.json',{ ...founder,links:[link] })
    await assert.rejects(build(),/founder\.json: invalid HTTPS URL in links\[0\]/)
  }
  await put('founder.json',{ ...founder,links:['https://example.org/fixture'] })
  assert.equal((await build()).founder.links[0],'https://example.org/fixture')
})

async function portfolioFixture(t) {
  const { content,put,build } = await fixture(t)
  const projectPath = 'projects/fixture/project.json'
  const project = JSON.parse(await readFile(join(content,projectPath),'utf8'))
  await put(projectPath,{ ...project,locales:['en','zh-CN'] })
  await put('projects/fixture/zh-CN.md','合成项目说明。')
  const text = { en:'Review-only synthetic text', 'zh-CN':'仅供审阅的合成文本' }
  const founder = JSON.parse(await readFile(join(content,'founder.json'),'utf8'))
  const portfolio = {
    visibility:'review', headline:text, profile:text, highlights:[{ value:text,label:text }],
    experience:[{ id:'role',start:2020,end:2022,role:text,context:text,responsibility:text,decision:text,impact:text }],
    expertise:[{ id:'area',title:text,approach:text,projects:['fixture'],cases:['case'] }],
    cases:[{ id:'case',title:text,problem:text,responsibility:text,decision:text,impact:text }],
    work:[{ project:'fixture',role:text,tradeoff:text,evidence:[{
      kind:'contribution',label:text,url:'https://github.com/example-org/fixture/commit/'+'a'.repeat(40),
    }] }],
    principles:[{ id:'principle',title:text,description:text }],
  }
  return { content,put,build,founder,portfolio,project,projectPath }
}

test('an unapproved portfolio fails the public compiler and is confined to private About view data', async t => {
  const { content,put,build,founder,portfolio } = await portfolioFixture(t)
  assert.deepEqual((await build()).founder,founder)
  await put('founder.json',{ ...founder,portfolio })
  await assert.rejects(build(),/Founder portfolio requires private review mode/)
  const review = await build({ review:true })
  const path = join(content,'output.json')
  const previous = process.env.DEVCODEX_MANIFEST
  t.after(() => {
    if (previous === undefined) delete process.env.DEVCODEX_MANIFEST
    else process.env.DEVCODEX_MANIFEST = previous
  })
  process.env.DEVCODEX_MANIFEST = path
  await writeManifest(path,review)
  const service = new ContentService()
  for (const route of ['/about/','/zh/about/']) {
    assert.deepEqual(service.page(route).view.portfolio,portfolio)
    assert.deepEqual(service.page(route).view.founder,founder)
    assert.equal(service.page(route).title,route.startsWith('/zh/') ? '关于我' : 'About me')
    assert.equal(service.page(route).description,portfolio.headline[route.startsWith('/zh/') ? 'zh-CN' : 'en'])
  }
  for (const route of ['/','/zh/','/projects/fixture/','/blog/']) {
    const { view } = service.page(route)
    assert.equal(view.portfolio,undefined)
    assert.deepEqual(view.founder,founder)
  }
  await writeManifest(path,{ ...review,review:false })
  assert.equal(new ContentService().page('/about/').view.portfolio,undefined)
})

test('portfolio contract requires bilingual text, valid years and resolvable project and case links', async t => {
  const { content,put,build,founder,portfolio,project,projectPath } = await portfolioFixture(t)
  for (const [mutate,error] of [
    [draft=>{delete draft.profile['zh-CN']}, /founder\.json/],
    [draft=>{draft.visibility='unpublished'}, /founder\.json/],
    [draft=>{draft.experience[0].end=2019}, /Invalid portfolio experience dates/],
    [draft=>{draft.expertise[0].projects=['unknown']},/Unknown portfolio bilingual project/],
    [draft=>{draft.expertise[0].cases=['unknown']},/Unknown portfolio case/],
    [draft=>{draft.work.push(draft.work[0])},/founder\.json|Duplicate portfolio work project/],
  ]) {
    const draft = structuredClone(portfolio)
    mutate(draft)
    await put('founder.json',{ ...founder,portfolio:draft })
    await assert.rejects(build({ review:true }),error)
  }
  await put('founder.json',{ ...founder,portfolio })
  await put(projectPath,project)
  await rm(join(content,'projects/fixture/zh-CN.md'))
  await assert.rejects(build({ review:true }),/Unknown portfolio bilingual project: fixture/)
})

test('portfolio evidence only links to fixed official references in its own project', async t => {
  const { put,build,founder,portfolio } = await portfolioFixture(t)
  for (const [kind,url,error] of [
    ['contribution','javascript:alert(0)',/founder\.json/],
    ['contribution','https://user:pass@github.com/example-org/fixture/commit/'+'a'.repeat(40),/invalid HTTPS URL/],
    ['contribution','https://github.com/example-org/other/commit/'+'a'.repeat(40),/Invalid portfolio evidence/],
    ['implementation','https://github.com/example-org/fixture/blob/main/README.md',/Invalid portfolio evidence/],
    ['release','https://github.com/example-org/fixture/releases/tag/v1.0.0?untrusted=true',/Invalid portfolio evidence/],
  ]) {
    const draft = structuredClone(portfolio)
    Object.assign(draft.work[0].evidence[0],{ kind,url })
    await put('founder.json',{ ...founder,portfolio:draft })
    await assert.rejects(build({ review:true }),error)
  }
})

test('public portfolio requires content-bound approval and appears only on About', async t => {
  const { content,put,build,founder,portfolio } = await portfolioFixture(t)
  const publicPortfolio = { ...portfolio,visibility:'public' }
  await put('founder.json',{ ...founder,portfolio:publicPortfolio })
  await assert.rejects(build(),/requires approval bound to its exact content/)
  const approval = { founder:founder.id,approvedOn:'2026-01-10',
    portfolioSHA256:createHash('sha256').update(JSON.stringify(publicPortfolio)).digest('hex') }
  await put('founder-publication.json',{ ...approval,founder:'someone-else' })
  await assert.rejects(build(),/requires approval bound to its exact content/)
  await put('founder-publication.json',approval)
  const published = await build()
  const path = join(content,'compiled.json')
  const previous = process.env.DEVCODEX_MANIFEST
  t.after(() => {
    if (previous === undefined) delete process.env.DEVCODEX_MANIFEST
    else process.env.DEVCODEX_MANIFEST = previous
  })
  process.env.DEVCODEX_MANIFEST = path
  await writeManifest(path,published)
  const service = new ContentService()
  assert.deepEqual(service.page('/about/').view.portfolio,publicPortfolio)
  assert.deepEqual(service.page('/zh/about/').view.portfolio,publicPortfolio)
  assert.equal(service.page('/').view.portfolio,undefined)
  assert.deepEqual(service.page('/').view.founder,founder)
  assert(!JSON.stringify(published.search).includes(publicPortfolio.headline.en))
  await rm(path)
  await put('founder.json',{ ...founder,portfolio:{ ...publicPortfolio,headline:{ en:'changed','zh-CN':'变更' } } })
  await assert.rejects(build(),/requires approval bound to its exact content/)
  await put('founder.json',{ ...founder,portfolio })
  await assert.rejects(build({review:true}),/record requires a public portfolio/)
})

test('published editorial articles attribute the organization in view and RSS', async t => {
  const { content,post,build } = await fixture(t)
  await post('editorial',{author:'unknown-author'})
  await assert.rejects(build(),/Unknown post author/)
  await post('editorial',{author:'devcodex-labs',publishedAt:null})
  await assert.rejects(build(),/Published post requires a date/)
  await post('editorial',{author:'devcodex-labs'})
  const manifest = await build()
  assert(discovery(manifest,true).get('zh/rss.xml').includes('<dc:creator>Fixture</dc:creator>'))
  const previous = process.env.DEVCODEX_MANIFEST
  t.after(() => {
    if (previous === undefined) delete process.env.DEVCODEX_MANIFEST
    else process.env.DEVCODEX_MANIFEST = previous
  })
  process.env.DEVCODEX_MANIFEST = join(content,'compiled.json')
  await writeManifest(process.env.DEVCODEX_MANIFEST,manifest)
  assert.deepEqual(new ContentService().page('/zh/blog/editorial/').view.post.byline,{
    name:'Fixture',type:'Organization',url:'https://devcodex-labs.github.io/',
  })
})

test('public article summary and localized search labels are independent of SEO metadata', async t => {
  const { post,put,build } = await fixture(t)
  await put('taxonomies.json',{
    categories:[{id:'engineering',title:{en:'Engineering infrastructure','zh-CN':'工程基础设施'}}],
    tags:[{id:'runtime',title:{en:'Execution boundary','zh-CN':'执行边界'}}],
    series:[],
  })
  await post('labels',{ lang:'zh-CN',category:'engineering',tags:['runtime'],summary:'本地执行摘要',
    seo:{title:'搜索引擎标题',description:'仅用于搜索引擎元信息'} },'本地正文。')
  const manifest = await build()
  const page = manifest.pages.find(page=>page.path==='/zh/blog/labels/')
  assert.equal(page.summary,'本地执行摘要')
  assert.equal(page.description,'仅用于搜索引擎元信息')
  for (const query of ['工程基础设施','执行边界','本地执行摘要']) {
    assert.equal(searchContent(manifest.search['zh-CN'],{query})[0].path,page.path)
  }
  assert.equal(searchContent(manifest.search['zh-CN'],{query:'仅用于搜索引擎元信息'}).length,0)
})

test('Markdown uses GFM, sanitized links, distinct heading anchors, and trusted math output', async () => {
  const tick = String.fromCharCode(96)
  const result = await markdown('## 标题\n\n## 标题\n\n| A | B |\n|---|---|\n|x|y|\n\n'+tick.repeat(3)+'ts\nconst x = 1\n'+tick.repeat(3)+'\n\n$x^2$', 'sample')
  assert.deepEqual(result.headings.map(row=>row.id),['user-content-section-标题','user-content-section-标题-2'])
  assert.match(result.html,/<table>/)
  assert.match(result.html,/language-ts/)
  assert.match(result.html,/hljs-keyword/)
  assert.match(result.html,/<math\b/)
  const footnote = (await markdown('Aside[^x].\n\n[^x]: A note.', 'footnote')).html
  for (const match of footnote.matchAll(/href="#([^"]+)"/g)) assert(footnote.includes('id="' + match[1] + '"'))
  for (const source of ['<script>alert(1)</script>','[bad](javascript:alert(1))','[bad](/%2e%2e/private)',
    '![bad](https://example.org/profile.png)','![bad][img]\n\n[img]: https://example.org/profile.png',
    tick.repeat(3)+'mermaid\nflowchart TD\nclick a "https://example.org"\n'+tick.repeat(3)]) {
    await assert.rejects(markdown(source,'negative'))
  }
  assert.throws(()=>frontMatter('---\nslug: one\nslug: two\n---\nBody','duplicate'),/invalid front matter/)
})

test('GitHub sync only requests approved public repositories and paginates releases', async () => {
  const calls = []
  const project = { id:'fixture', visibility:'public', repository:'example-org/fixture' }
  const url = 'https://github.com/example-org/fixture'
  const info = { private:false,full_name:project.repository,html_url:url,archived:false, stargazers_count:4, license:null,updated_at:'2026-01-01T00:00:00Z' }
  const result = await fetchPublicMetadata([project,{ visibility:'review',repository:'ignored/secret' }],{ request: async (path,options)=>{
    assert(!('authorization' in options.headers))
    calls.push(path)
    if (!path.includes('/releases')) return Response.json(info)
    if (path.endsWith('&page=1')) return Response.json(Array.from({length:30},()=>({ draft:false,prerelease:true })))
    return Response.json([{ draft:false,prerelease:false,tag_name:'v1.0.0',html_url:url+'/releases/tag/v1.0.0',published_at:info.updated_at }])
  } })
  assert.equal(calls.length,3)
  assert.equal(result.repositories[0].release.tag,'v1.0.0')
  await assert.rejects(fetchPublicMetadata([project],{ request:async()=>Response.json({...info, private:true}) }),/public allowlist/)
  await assert.rejects(fetchPublicMetadata([project],{ request:async()=>new Response(null,{status:429}) }),/429/)
  await assert.rejects(fetchPublicMetadata([project],{ request:async path=>Response.json(path.includes('/releases') ?
    [] : { ...info,html_url:'https://github.com/example-org/other' }) }),/Repository URL/)
  await assert.rejects(fetchPublicMetadata([project],{ request:async path=>Response.json(path.includes('/releases') ?
    [] : { ...info,updated_at:'not-a-date' }) }),/metadata timestamp/)
  await assert.rejects(fetchPublicMetadata([project],{ request:async path=>Response.json(path.includes('/releases') ?
    [{ draft:false,prerelease:false,tag_name:'v1',html_url:url+'/releases/tag/v2',published_at:info.updated_at }] : info) }),/Release URL/)
})

test('studio selections stay stable and preserve the rest of the project catalog',async()=>{
  const { selected, preferred, opening } = await import('../src/frontend/features/studio.ts')
  const entries = ['extra',...opening.slice().reverse()].map(id=>({ id,maturity:'released' }))
  assert.deepEqual(preferred(entries).map(item=>item.id),[...opening,'extra'])
  assert.deepEqual(selected(entries).map(item=>item.id),['vextjs','monsqlize','schema-dsl','codex-bridge','devcodex','capability-graph'])
  entries.find(item=>item.id==='vextjs').maturity='preview'
  assert.deepEqual(selected(entries).map(item=>item.id),['monsqlize','schema-dsl','codex-bridge','devcodex','capability-graph'])
})

test('article topic shortcuts are language independent and allow multiple topics',async()=>{
  const { articleTopics }=await import('../src/services/content.ts')
  assert.deepEqual(articleTopics(['vextjs','monsqlize','vextjs']),['node','database'])
  assert.deepEqual(articleTopics(['codex-bridge']),['ai'])
  assert.deepEqual(articleTopics([]),[])
})

test('daily posts change latest links and discovery without changing the hero or projects',async t=>{
  const {content,post,build}=await fixture(t)
  await post('older',{featured:true})
  const before=await build()
  await post('daily',{publishedAt:'2026-01-11',title:'新文章'})
  const one=await build()
  assert.equal(one.pages.find(p=>p.path==='/zh/blog/daily/').alternate,undefined)
  await post('daily',{lang:'en',publishedAt:'2026-01-11',title:'Daily',translationOf:{id:'daily',lang:'zh-CN'}})
  await post('older',{updatedAt:'2026-01-12',featured:true})
  const after=await build()
  assert.deepEqual(before.pages.filter(p=>p.kind==='home'),after.pages.filter(p=>p.kind==='home'))
  assert.deepEqual(before.projects,after.projects)
  const files=discovery(after,true)
  for(const [lang,prefix] of [['zh-CN','zh/'],['en','']]){
    assert.equal(searchContent(after.search[lang].filter(x=>x.kind==='post'))[0].id,'daily')
    assert.match(files.get(prefix+'rss.xml'),/blog\/daily\//)
    assert.ok(files.get('sitemap.xml').includes('/'+prefix+'blog/daily/'))
  }
  await post('another',{publishedAt:'2026-01-11'})
  assert.deepEqual(searchContent((await build()).search['zh-CN']).slice(0,2).map(x=>x.id),['another','daily'])
  for(const id of ['daily','another']) await rm(join(content,'posts',id),{recursive:true})
  await post('older',{featured:true})
  assert.deepEqual((await build()).pages,before.pages)
})

test('studio inventory excludes unrelated files and fails closed on missing or invalid artwork',async t=>{
  const {studioFiles}=await import('../scripts/studio-assets.mjs')
  const {cp}=await import('node:fs/promises')
  const root=await mkdtemp(join(tmpdir(),'studio-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const dir=join(root,'assets/studio')
  await cp(new URL('../assets/studio/',import.meta.url),dir,{recursive:true})
  await writeFile(join(dir,'unlisted.webp'),'not published')
  assert.equal((await studioFiles(root)).has('assets/studio/unlisted.webp'),false)
  await writeFile(join(dir,'desk.webp'),'broken')
  await assert.rejects(studioFiles(root),/desk.webp/)
  await rm(join(dir,'desk.webp'))
  await assert.rejects(studioFiles(root),/ENOENT/)
})

test('the project directory keeps all stages, including newly published projects without a group',async()=>{
  const { groupProjects, sections }=await import('../src/frontend/features/studio.ts')
  const ids=sections.flatMap(section=>section.ids)
  assert.equal(new Set(ids).size,ids.length)
  const catalog=['new-project',...ids].map(id=>({id}))
  const groups=groupProjects(catalog.reverse())
  assert.equal(groups.length,6)
  assert.deepEqual(groups.flatMap(g=>g.rows.map(r=>r.id)),[...ids,'new-project'])
  assert.deepEqual(groupProjects([]),[])
})
