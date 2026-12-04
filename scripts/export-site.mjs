import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { copyFile, lstat, mkdir, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { invalidateCandidate, readyMarker } from './candidate-state.mjs'
import { validateOutputPaths } from './output-paths.mjs'
import { withSsr } from './ssr-process.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const client = join(root, 'dist', 'client')
const output = join(root, 'out')
const work = join(root, '.export-work')
const candidate = join(work, 'candidate')
const publicOrigin = 'https://devcodex-labs.github.io'
const pages = [
  { path: '/', file: 'index.html', title: 'DevCodex Labs', description: 'Open source projects from DevCodex Labs.', locale: 'en-US' },
  { path: '/zh/', file: 'zh/index.html', title: 'DevCodex Labs', description: 'DevCodex Labs 的开源项目。', locale: 'zh-CN' },
  { path: '/404', file: '404.html', title: 'Page not found', description: 'The requested page could not be found.', locale: 'en-US', status: 404 },
]
const probes = [
  { path: '/preview/alpha/', title: 'T01 smoke fixture: alpha', description: 'For loopback checks only.', locale: 'en-US' },
  { path: '/preview/beta/', title: 'T01 smoke fixture: beta', description: '仅用于回环验证。', locale: 'zh-CN' },
  { ...pages[2], path: '/preview/missing/', file: undefined },
]

async function requireFile(path) {
  assert((await lstat(path)).isFile(), 'Expected regular file: ' + path)
}

async function completionReceipt() {
  const info = await lstat(work, { bigint: true }).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (info?.isDirectory()) {
    return work + '.completed-' + [info.dev, info.ino, info.birthtimeNs].join('-')
  }
}

async function discardCompletedWork(receipt) {
  try {
    await rm(work, { recursive: true, force: true })
  } catch (error) {
    try {
      if (receipt === await completionReceipt()) await writeFile(receipt, '', { flag: 'wx' })
    } catch (receiptError) {
      console.warn('Could not record completed export workspace:', receiptError)
    }
    throw error
  }
}

async function acquireWork() {
  try {
    await mkdir(work)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    const receipt = await completionReceipt()
    if (!receipt || !(await lstat(receipt).catch(error => {
      if (error.code !== 'ENOENT') throw error
    }))?.isFile()) throw error

    // Only one caller can consume the receipt for this exact directory.
    await unlink(receipt)
    await discardCompletedWork(receipt)
    await mkdir(work)
  }
  return completionReceipt()
}

async function verifyDocument(origin, page, buildId, assets) {
  const response = await fetch(origin + page.path, {
    headers: { accept: 'text/html', 'accept-language': page.locale === 'en-US' ? 'zh-CN' : 'en-US' },
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
  })
  const status = page.status ?? 200
  assert.equal(response.status, status, page.path)
  assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/i)
  const body = Buffer.from(await response.arrayBuffer())
  const html = body.toString('utf8')
  assert(html.includes('<h1>' + page.title + '</h1>'), page.path)
  assert(html.includes('<title>' + page.title + '</title>'), page.path)
  assert(html.includes('<html lang="' + page.locale + '"'), page.path)
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/)
  assert(html.includes('name="description" content="' + page.description + '"'), page.path)
  const data = JSON.parse(html.match(/<script[^>]*id="__VEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1] ?? 'null')
  assert.equal(data?.buildId, buildId, page.path)
  assert.equal(data.options.locale, page.locale, page.path)
  if (status === 200) {
    const links = html.match(/<link[^>]+>/g) ?? []
    const canonical = links.filter(link => link.includes('rel="canonical"'))
    assert.equal(canonical.length, 1, page.path)
    assert(canonical[0].includes('href="' + publicOrigin + page.path + '"'), page.path)
    const alternates = page.path.startsWith('/preview/') ? ['/preview/alpha/', '/preview/beta/'] : ['/', '/zh/']
    for (const [index, locale] of ['en', 'zh-CN'].entries()) {
      const matches = links.filter(link => link.includes('rel="alternate"') && link.includes('hreflang="' + locale + '"'))
      assert.equal(matches.length, 1, page.path)
      assert(matches[0].includes('href="' + publicOrigin + alternates[index] + '"'), page.path)
    }
  } else {
    assert(!html.includes('rel="canonical"'), page.path)
  }
  const linkedAssets = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)].map(match => match[1])
  assert(linkedAssets.some(file => file.endsWith('.js')) && linkedAssets.some(file => file.endsWith('.css')), page.path)
  for (const file of linkedAssets) assert(assets.includes(file), 'Asset missing from allowlist: ' + file)

  console.log('SSR', status, page.path, createHash('sha256').update(body).digest('hex'))
  return body
}

async function installCandidate() {
  const existing = await lstat(output).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  const backup = join(work, 'previous')
  const pendingMarker = join(work, 'ready')
  await writeFile(pendingMarker, randomUUID(), { flag: 'wx' })
  if (existing) {
    assert(existing.isDirectory() && !existing.isSymbolicLink(), 'out must be a local directory')
    await rename(output, backup)
  }
  let installed = false
  try {
    await rename(candidate, output)
    installed = true
    await rename(pendingMarker, readyMarker)
  } catch (error) {
    if (installed) await rename(output, candidate)
    if (existing) await rename(backup, output)
    throw error
  }
}

const receipt = await acquireWork()
let retainWork = false
let committed = false
try {
  await invalidateCandidate()
  for (const dir of [join(root, 'dist'), client, join(client, 'assets')]) {
    const info = await lstat(dir)
    assert(info.isDirectory() && !info.isSymbolicLink(), 'Expected local build directory: ' + dir)
  }
  const manifestPath = join(client, 'public-manifest.json')
  await requireFile(manifestPath)
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  assert.equal(manifest.kind, 'frontend-public-manifest')
  assert.equal(manifest.schemaVersion, 1)
  assert.match(manifest.buildId, /^vext-[a-f0-9]+$/)
  validateOutputPaths(manifest.files)
  // Vext's public manifest can also include framework shell HTML. Export only fingerprinted browser JS/CSS.
  const assets = manifest.files.filter(file => /^assets\/[a-z0-9-]+-[A-Z0-9]{8}\.(?:js|css)$/i.test(file))
  assert(assets.some(file => file.endsWith('.js')) && assets.some(file => file.endsWith('.css')))
  validateOutputPaths([...pages.map(page => page.file), '.nojekyll', ...assets])

  await mkdir(candidate)
  await mkdir(join(candidate, 'assets'))
  await withSsr(async origin => {
    for (const page of [...pages, ...probes]) {
      const body = await verifyDocument(origin, page, manifest.buildId, assets)
      if (!page.file) continue
      assert(!/T01 smoke fixture|\/preview\//.test(body.toString('utf8')))
      const destination = join(candidate, page.file)
      await mkdir(join(destination, '..'), { recursive: true })
      await writeFile(destination, body, { flag: 'wx' })
    }
    for (const [url, mime] of [['/docs', null], ['/unknown-t01/', null], ...assets.map(file => [
      '/' + file, file.endsWith('.css') ? /^text\/css\b/ : /^(?:text|application)\/javascript\b/,
    ])]) {
      const res = await fetch(origin + url, { headers: { accept: mime ? '*/*' : 'text/html' }, redirect: 'manual', signal: AbortSignal.timeout(5000) })
      assert.equal(res.status, mime ? 200 : 404, url)
      if (mime) {
        assert.match(res.headers.get('content-type') ?? '', mime)
        const file = join(client, url.slice(1))
        await requireFile(file)
        const local = await readFile(file)
        assert(local.equals(Buffer.from(await res.arrayBuffer())), url)
        assert(!/sourceMappingURL=|T01 smoke fixture/.test(local.toString('utf8')), url)
        await copyFile(file, join(candidate, url.slice(1)))
        console.log('SSR asset', res.status, url)
      } else {
        await res.body?.cancel()
        console.log('SSR missing', res.status, url)
      }
    }
  })
  await writeFile(join(candidate, '.nojekyll'), '')
  execFileSync(process.execPath, ['--test', join(root, 'tests', 'candidate.test.mjs')], {
    stdio: 'inherit',
    env: { ...process.env, DEVCODEX_CANDIDATE_DIR: candidate },
  })
  try {
    await installCandidate()
  } catch (error) {
    retainWork = await lstat(join(work, 'previous')).then(() => true, error => error.code !== 'ENOENT')
    throw error
  }
  committed = true
  console.log('Local candidate', manifest.buildId, pages.length, 'HTML files,', assets.length, 'browser assets and .nojekyll')
} finally {
  if (committed) {
    try {
      await discardCompletedWork(receipt)
    } catch (error) {
      console.warn('Candidate installed and ready; export workspace cleanup failed:', error)
    }
  } else if (!retainWork) {
    await rm(work, { recursive: true, force: true })
  }
}
