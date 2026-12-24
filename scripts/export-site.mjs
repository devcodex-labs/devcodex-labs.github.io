import { studioFiles } from './studio-assets.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { copyFile, lstat, mkdir, readFile, realpath, rename, rm, unlink, writeFile } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { invalidateCandidate, readyMarker } from './candidate-state.mjs'
import { discovery, publicationMode } from './discovery.mjs'
import { fontFiles } from './public-fonts.mjs'
import { manifestFile } from './compile-content.mjs'
import { validateOutputPaths } from './output-paths.mjs'
import { withSsr } from './ssr-process.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const reviewDir = process.env.DEVCODEX_REVIEW_DIR ? await realpath(process.env.DEVCODEX_REVIEW_DIR) : undefined
if (reviewDir) {
  const rel = relative(await realpath(root),reviewDir)
  assert(isAbsolute(rel) || rel.startsWith('..' + sep),'Use a dedicated review directory outside the checkout')
  assert.equal(manifestFile,join(reviewDir,'manifest.json'),'Review manifest must belong to its review directory')
} else {
  assert(!process.env.DEVCODEX_MANIFEST,'Public export requires the repository manifest')
}
const client = join(root, 'dist', 'client')
const output = join(reviewDir ?? root, 'out')
const work = join(reviewDir ?? root, '.export-work')
const marker = reviewDir ? join(reviewDir,'.candidate-ready') : readyMarker
const candidate = join(work, 'candidate')
const publicOrigin = 'https://devcodex-labs.github.io'
const outputFile = path => path.slice(1) + 'index.html'
const missing = { path: '/404', file: '404.html', title: 'Page not found', description: 'The requested page could not be found.', locale: 'en-US', status: 404 }
const searchFiles = ['site-data/search-en.json', 'site-data/search-zh.json']

async function writeOutput(file, bytes) {
  const destination = join(candidate,file)
  await mkdir(join(destination,'..'), { recursive: true })
  await writeFile(destination,bytes,{ flag: 'wx' })
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char])
}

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

async function verifyDocument(origin, page, buildId, assets, publication) {
  const response = await fetch(origin + page.path, {
    headers: { accept: 'text/html', 'accept-language': page.locale === 'en-US' ? 'zh-CN' : 'en-US' },
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
  })
  const status = page.status ?? 200
  assert.equal(response.status, status, page.path)
  assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/i)
  const body = Buffer.from(await response.arrayBuffer())
  const html = body.toString('utf8').replaceAll('&#x27;','&#39;')
  const heading = html.match(/<h1(?:\s[^>]*)?>(.*?)<\/h1>/s)?.[1]?.replace(/<[^>]+>/g,'')
  assert.equal(heading, escapeHtml(page.title), page.path)
  assert(html.includes('<title>' + escapeHtml(page.seoTitle ?? page.title) + '</title>'), page.path)
  assert(html.includes('<html lang="' + page.locale + '"'), page.path)
  const robots = status===200 && publication ? "index, follow" : "noindex, nofollow"
  assert(html.includes('<meta name="robots" content="' + robots + '"'), page.path)
  assert(html.includes('name="description" content="' + escapeHtml(page.description) + '"'), page.path)
  const data = JSON.parse(html.match(/<script[^>]*id="__VEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1] ?? 'null')
  assert.equal(data?.buildId, buildId, page.path)
  assert.equal(data.options.locale, page.locale, page.path)
  if (status === 200) {
    const links = html.match(/<link[^>]+>/g) ?? []
    const canonical = links.filter(link => link.includes('rel="canonical"'))
    assert.equal(canonical.length, 1, page.path)
    assert(canonical[0].includes('href="' + publicOrigin + page.path + '"'), page.path)
    assert(html.includes('property="og:url" content="' + publicOrigin + page.path + '"'), page.path)
    const alternates = links.filter(link => link.includes('rel="alternate"') && link.includes('hreflang='))
    assert.equal(alternates.length,page.alternate ? 2 : 0,page.path)
    if (page.alternate) {
      const paths = page.locale === 'en-US' ? [page.path,page.alternate] : [page.alternate,page.path]
      for (const [index, locale] of ['en', 'zh-CN'].entries()) {
        assert(alternates.some(link => link.includes('hreflang="' + locale + '"') &&
          link.includes('href="' + publicOrigin + paths[index] + '"')),page.path)
      }
    }
  } else {
    assert(!html.includes('rel="canonical"'), page.path)
  }
  const linkedAssets = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)].map(match => match[1])
  assert(linkedAssets.some(file => file.endsWith('.js')) && linkedAssets.some(file => file.endsWith('.css')), page.path)
  for (const [,file] of html.matchAll(/\/(assets\/studio\/[a-z0-9-]+[.]webp)/g)) assert(assets.includes(file),file)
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
    await rename(pendingMarker, marker)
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
  await invalidateCandidate(marker)
  for (const dir of [join(root, 'dist'), client, join(client, 'assets')]) {
    const info = await lstat(dir)
    assert(info.isDirectory() && !info.isSymbolicLink(), 'Expected local build directory: ' + dir)
  }
  const manifestPath = join(client, 'public-manifest.json')
  await requireFile(manifestPath)
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  const content = JSON.parse(await readFile(manifestFile,'utf8'))
  assert.equal(content.schemaVersion,1)
  assert.equal(content.review,Boolean(reviewDir),'Manifest does not match export visibility')
  const publication = publicationMode(process.argv.slice(2),content)
  process.env.DEVCODEX_PUBLICATION = publication ? '1' : '0'
  const indexes = discovery(content,publication)
  const fonts = await fontFiles(root)
  const studio = await studioFiles(root)
  const pages = [...content.pages.map(page => ({ ...page, file: outputFile(page.path) })),missing]
  assert.equal(manifest.kind, 'frontend-public-manifest')
  assert.equal(manifest.schemaVersion, 1)
  assert.match(manifest.buildId, /^vext-[a-f0-9]+$/)
  validateOutputPaths(manifest.files)
  // Vext's public manifest can also include framework shell HTML. Export only fingerprinted browser JS/CSS.
  const assets = manifest.files.filter(file => /^assets\/[a-z0-9][a-z0-9.-]*-[A-Z0-9]{8}\.(?:js|css)$/i.test(file))
  assert(assets.some(file => file.endsWith('.js')) && assets.some(file => file.endsWith('.css')))
  validateOutputPaths([...pages.map(page => page.file), '.nojekyll', ...assets, ...content.assets, ...fonts.keys(),...studio.keys(), ...searchFiles, ...indexes.keys(),
    ...content.redirects.map(redirect => outputFile(redirect.from))])

  await mkdir(candidate)
  await mkdir(join(candidate, 'assets'))
  await withSsr(async origin => {
    for (const page of pages) {
      const body = await verifyDocument(origin, page, manifest.buildId, [...assets,...content.assets,...fonts.keys(),...studio.keys()], publication)
      await writeOutput(page.file,body)
    }
    for (const [url, mime] of [['/unknown-site-route/', null], ['/projects/unknown-site-project/', null], ...assets.map(file => [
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
  for (const file of content.assets) {
    let parent = reviewDir ?? root
    for (const segment of file.split('/').slice(0,-1)) {
      parent = join(parent,segment)
      assert((await lstat(parent)).isDirectory(),'Unsafe content asset directory: ' + parent)
    }
    const source = join(reviewDir ?? root,file)
    await requireFile(source)
    await writeOutput(file,await readFile(source))
  }
  for (const [file, bytes] of [...fonts,...studio,...indexes]) await writeOutput(file,bytes)
  for (const [index, lang] of ['en','zh-CN'].entries()) {
    await writeOutput(searchFiles[index],JSON.stringify(content.search[lang]) + '\n')
  }
  for (const redirect of content.redirects) {
    const target = escapeHtml(redirect.to)
    await writeOutput(outputFile(redirect.from),'<!doctype html><html lang="en"><meta charset="utf-8">' +
      '<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=' + target +
      '"><link rel="canonical" href="' + publicOrigin + target + '"><title>Page moved</title><a href="' + target + '">Continue</a></html>')
  }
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
  console.log('Local candidate', manifest.buildId, pages.length, 'HTML files,', assets.length, 'browser assets,', fonts.size, 'font files,',studio.size, 'studio illustrations,', indexes.size, 'discovery files and .nojekyll')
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
