import { studioFiles } from '../scripts/studio-assets.mjs'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, test } from 'node:test'
import { discovery } from '../scripts/discovery.mjs'
import { fontFiles } from '../scripts/public-fonts.mjs'
import { manifestFile } from '../scripts/compile-content.mjs'
import { validateOutputPaths } from '../scripts/output-paths.mjs'
import { previewSite, serveCandidate } from '../scripts/preview-site.mjs'

const staged = process.env.DEVCODEX_CANDIDATE_DIR
const root = staged ?? fileURLToPath(new URL('../out/', import.meta.url))
const manifest = JSON.parse(await readFile(manifestFile,'utf8'))
const publication = process.env.DEVCODEX_PUBLICATION === '1'
const indexes = discovery(manifest,publication)
const fonts = await fontFiles(fileURLToPath(new URL('../',import.meta.url)))
const studio = await studioFiles(fileURLToPath(new URL("../",import.meta.url)))
const { server, origin } = staged ? await serveCandidate(staged) : await previewSite()
after(() => new Promise((resolve,reject) => server.close(error => error ? reject(error) : resolve())))
const get = path => fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(5000) })
const fileFor = route => route.slice(1) + 'index.html'

test('candidate contains only inventoried pages, content files and browser resources', async () => {
  const files = (await readdir(root,{ recursive: true, withFileTypes: true })).filter(entry => entry.isFile())
    .map(entry => relative(root,join(entry.parentPath,entry.name)).replaceAll('\\','/'))
  validateOutputPaths(files)
  const bundle = /^assets\/[a-z0-9][a-z0-9.-]*-[a-z0-9]{8}\.(js|css)$/i
  const expected = ['.nojekyll','404.html','site-data/search-en.json','site-data/search-zh.json',
    ...manifest.pages.map(page => fileFor(page.path)), ...manifest.assets, ...indexes.keys(), ...fonts.keys(), ...studio.keys(), ...manifest.redirects.map(move => fileFor(move.from))]
  assert.deepEqual(files.filter(file => !bundle.test(file)).sort(),expected.sort())
  assert.equal((await readFile(join(root,'.nojekyll'))).length,0)
  for (const file of files.filter(file => bundle.test(file) || manifest.assets.includes(file) || fonts.has(file) || studio.has(file))) {
    const response = await get('/'+file)
    assert.equal(response.status,200,file)
    const mime = file.endsWith('.css') ? /^text\/css/ : file.endsWith('.js') ? /^text\/javascript/ :
      file.endsWith('.woff2') ? /^font\/woff2/ : file.endsWith('.txt') ? /^text\/plain/ : /^image\//
    assert.match(response.headers.get('content-type'),mime)
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile(join(root,file)))
  }
})
for (const page of manifest.pages) {
  test('static deep link and locale for ' + page.path, async () => {
    const url = manifest.site.origin + page.path
    const body = await readFile(join(root,fileFor(page.path)),'utf8')
    assert(body.includes('<html lang="' + page.locale + '"'))
    assert(body.includes('name="robots" content="' + (publication ? 'index, follow' : 'noindex, nofollow') + '"'))
    assert(body.includes('property="og:url" content="' + url + '"'))
    assert(body.includes('rel="canonical" href="' + url + '"'))
    for (let i = 0; i < 2; i++) {
      const response = await get(page.path)
      assert.equal(response.status,200)
      assert.match(response.headers.get('content-type'),/^text\/html/)
      assert.equal(await response.text(),body)
    }
    if (page.alternate) {
      const response = await get(page.alternate)
      assert.equal(response.status,200)
      await response.body.cancel()
    }
  })
}
test('both search indexes match the manifest', async () => {
  for (const [language, suffix] of [['en','en'],['zh-CN','zh']]) {
    const response = await get('/site-data/search-' + suffix + '.json')
    assert.equal(response.status,200)
    assert.deepEqual(await response.json(),manifest.search[language])
  }
})
test('discovery files come from the manifest and use specific static MIME types',async()=>{
  for(const [file,expected] of indexes) {
    const response=await get('/'+file)
    assert.equal(response.status,200,file)
    const mime=file.endsWith('rss.xml') ? /^application\/rss\+xml/ :
      file.endsWith('.xml') ? /^application\/xml/ : file.endsWith('.json') ? /^application\/json/ : /^text\/plain/
    assert.match(response.headers.get('content-type'),mime)
    assert.equal(await response.text(),expected,file)
  }
})

test('directory redirect lands directly at the slash URL', async () => {
  const response = await get('/zh')
  assert.equal(response.status,301)
  assert.equal(response.headers.get('location'),'/zh/')
})
for (const path of ['/blog/unknown-site-post/','/preview/alpha/','/api/health','/public-manifest.json','/zh/__vext.page.json']) {
  test('unexported path returns standalone 404 for ' + path, async () => {
    const response = await get(path)
    assert.equal(response.status,404)
    assert.match(response.headers.get('content-type'),/^text\/html/)
    assert.equal(await response.text(),await readFile(join(root,'404.html'),'utf8'))
  })
}

test('studio keeps the selected projects and the daily feed separate',async()=>{
  if(manifest.review) return
  for(const [prefix,lang] of [['','en'],['zh/','zh-CN']]){
    const html=await readFile(join(root,prefix,'index.html'),'utf8')
    const selected=[...html.matchAll(/class="row project-row" href="([^"]+)"/g)].map(x=>x[1])
    assert.deepEqual(selected,['vextjs','devcodex','monsqlize','intent-runtime','codex-bridge'].map(id=>'/'+prefix+'projects/'+id+'/'))
    const latest=manifest.search[lang].filter(item=>item.kind==='post').sort((a,b)=>b.date.localeCompare(a.date)||a.path.localeCompare(b.path,'en')).slice(0,5)
    assert.deepEqual([...html.matchAll(/class="row note-row" href="([^"]+)"/g)].map(x=>x[1]),latest.map(x=>x.path))
  }
})

test('both About pages include the founder story, experiments and working local destinations', async () => {
  for (const prefix of ['/','/zh/']) {
    const html = await readFile(join(root,fileFor(prefix+'about/')),'utf8')
    const story = html.match(/<article class="founder-journey"[\s\S]*?<\/main>/)?.[0]
    assert(story)
    assert.equal((story.match(/<section /g) ?? []).length, 6)
    for (const section of ['building','story','work','experiments','career','practice','ai-2026','contact','principles','community']) {
      assert(story.includes('id="'+section+'"'),section)
    }
    const timeline = story.match(/<nav class="years"[\s\S]*?<\/nav>/)?.[0]
    assert(timeline?.includes('<a href="#experiments"><b>2023</b><span>' +
      (prefix === '/' ? 'Explored generative AI' : '开始探索 AIGC') + '</span>'))
    assert.equal((story.match(/<a class="work"/g) ?? []).length,5)
    assert.match(timeline, /href="#ai-2026"><b>2026<\/b>/)
    assert.equal((story.match(/class="track"/g) ?? []).length,5)
    assert.equal((story.match(/<time>/g) ?? []).length,4)
    for (const label of ['FlowKit','DevCodex','Capability Graph','Intent Runtime','Codex Bridge',prefix==='/'?'webhook':'Webhook','Node.js']) {
      assert(story.includes(label),label)
    }
    assert(!story.includes('class="sample"'))
    assert(story.includes('<details class="history">'))
    assert(story.includes('Rocky Shi'))
    for (const repo of ['train-your-own-voice','train-your-own-voice-model','fooocus','fooocus_models','jupyter','nodecloud']) {
      assert(story.includes('href="https://huggingface.co/shihuojian/'+repo+'"'))
    }
    for (const word of ['Clouds_CMS','ndcc_routes','NodeStack','VextJS','Fooocus','JupyterLab',
        prefix === '/' ? 'vocal separation' : '人声分离']) assert(story.includes(word),word)
    for (const [,href] of story.matchAll(/href="([^"]+)"/g)) {
      if (href.startsWith('#')) assert(html.includes('id="'+href.slice(1)+'"'),href)
      if (href.startsWith('/')) {
        assert.equal(href.startsWith('/zh/'),prefix === '/zh/',href)
        assert((await get(href)).ok,href)
      }
    }
  }
})

test('both languages link the two research spotlights separately from selected work', async () => {
  if (manifest.review) return
  for (const [prefix, heading, flowStage, knowkitStage] of [
    ['/', 'Currently building', 'V2 in redesign', 'Planning · 0.0.1 docs package'],
    ['/zh/', '当前重点研发', 'V2 重构中', '规划阶段 · 0.0.1 文档包'],
  ]) {
    const paths = ['flowkit','knowkit'].map(id => prefix + 'projects/' + id + '/')
    const home = await readFile(join(root,fileFor(prefix)),'utf8')
    const list = await readFile(join(root,fileFor(prefix+'projects/')),'utf8')
    const homeResearch = home.match(/<section class="band research"[\s\S]*?<\/section>/)?.[0]
    const projectResearch = list.match(/<section class="leading" aria-labelledby="project-research">[\s\S]*?<\/section>/)?.[0]
    assert(homeResearch && projectResearch)
    for (const section of [homeResearch,projectResearch]) {
      for (const text of [heading,flowStage,knowkitStage,'GraphRAG']) assert(section.includes(text),text)
      assert.deepEqual([...new Set([...section.matchAll(/href="([^"]+)"/g)].map(link=>link[1]))],paths)
    }
    const selected = list.match(/<section class="leading">[\s\S]*?<\/section>/)?.[0]
    assert(selected)
    for (const path of paths) {
      assert(!selected.includes('href="'+path+'"'),path)
      assert.equal((await get(path)).status,200,path)
    }
  }
})

test('project listings and detail pages retain their existing content', async () => {
  if (manifest.review) return
  for (const prefix of ['', 'zh/']) {
    const read = async slug => readFile(join(root, prefix, 'projects', slug,'index.html'),'utf8')
    const list = await read('')
    assert.equal((list.match(/class="line proj"/g) ?? []).length, manifest.projects.length)
    assert.equal((list.match(/class="band group"/g) ?? []).length,6)
    const flow = await read('flowkit')
    assert(flow.includes('archive/v1') && flow.includes('00-refactor-requirements.md'))
    assert(flow.includes('Codex CLI') && flow.includes(prefix?'专有许可':'Proprietary'))
    assert(!flow.includes('npm install'))
    const coding = await read('devcodex')
    for (const term of ['80+','GitHub Copilot','Claude Code','Cursor','devcodex status']) assert(coding.includes(term),term)
    const intent = await read('intent-runtime')
    assert.equal((intent.match(/class="sample"/g) ?? []).length,2)
    assert(intent.includes('000123') && intent.includes('schema-dsl@3.0.4'))
  }
})
