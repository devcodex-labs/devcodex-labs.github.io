import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, test } from 'node:test'
import { validateOutputPaths } from '../scripts/output-paths.mjs'
import { previewSite, serveCandidate } from '../scripts/preview-site.mjs'

const staged = process.env.DEVCODEX_CANDIDATE_DIR
const root = staged ?? fileURLToPath(new URL('../out/', import.meta.url))
const { server, origin } = staged ? await serveCandidate(staged) : await previewSite()
after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())))
const get = path => fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(5000) })

test('the candidate contains only HTML, .nojekyll, and fingerprinted browser assets', async () => {
  const tree = (await readdir(root, { recursive: true, withFileTypes: true }))
    .map(entry => ({
      path: relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/'),
      file: entry.isFile(),
    }))
  const files = tree.filter(entry => entry.file).map(entry => entry.path)
  validateOutputPaths(files)
  const assetName = /^assets\/[a-z0-9-]+-[a-z0-9]{8}\.(js|css)$/i
  assert.deepEqual(tree.filter(entry => !entry.file).map(entry => entry.path).sort(), ['assets', 'zh'])
  assert.deepEqual(files.filter(file => !assetName.test(file)).sort(), ['.nojekyll', '404.html', 'index.html', 'zh/index.html'])
  assert.equal((await readFile(join(root, '.nojekyll'))).length, 0)
  for (const file of files.filter(file => assetName.test(file))) {
    const response = await get('/' + file)
    assert.equal(response.status, 200, file)
    assert.match(response.headers.get('content-type'), file.endsWith('.css') ? /^text\/css/ : /^text\/javascript/)
    assert.equal(await response.text(), await readFile(join(root, file), 'utf8'))
  }
})
for (const [path, file, lang, counterpart] of [
  ['/', 'index.html', 'en-US', '/zh/'],
  ['/zh/', 'zh/index.html', 'zh-CN', '/'],
]) {
  test('static direct, reload, and exact SEO landing URLs for ' + path, async () => {
    const url = 'https://devcodex-labs.github.io' + path
    const body = await readFile(join(root, file), 'utf8')
    assert(body.includes('<html lang="' + lang + '"'))
    assert(body.includes('rel="canonical" href="' + url + '"'))
    assert(body.includes('href="' + counterpart + '"'))
    for (const target of [path, path, counterpart]) {
      const response = await get(target)
      assert.equal(response.status, 200)
      assert.match(response.headers.get('content-type'), /^text\/html/)
      if (target === path) assert.equal(await response.text(), body)
      else await response.body.cancel()
    }
  })
}
test('directory redirect lands directly at the slash URL', async () => {
  const response = await get('/zh')
  assert.equal(response.status, 301)
  assert.equal(response.headers.get('location'), '/zh/')
})
for (const path of ['/blog/missing/', '/preview/alpha/', '/docs/', '/api/health', '/public-manifest.json', '/zh/__vext.page.json']) {
  test('an unexported request returns the standalone 404 and status for ' + path, async () => {
    const response = await get(path)
    assert.equal(response.status, 404)
    assert.match(response.headers.get('content-type'), /^text\/html/)
    const body = await response.text()
    assert.equal(body, await readFile(join(root, '404.html'), 'utf8'))
    assert.match(body, /<h1>Page not found<\/h1>/)
  })
}
