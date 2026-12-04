import { readFile, realpath } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { checkedMetadata } from './content-contracts.mjs'
import { manifestFile, writeManifest } from './compile-content.mjs'

const repoRoot = fileURLToPath(new URL('../', import.meta.url))

export async function fetchPublicMetadata(projects, { request = fetch, now = () => new Date(), pause = delay } = {}) {
  async function get(path) {
    const url = 'https://api.github.com' + path
    const tryGet = () => request(url,{ headers: { accept: 'application/vnd.github+json' }, redirect: 'error', signal: AbortSignal.timeout(8000) })
    let response = await tryGet()
    const wait = Number(response.headers.get('retry-after'))
    if ([429,503].includes(response.status) && wait > 0 && wait <= 3) {
      await response.body?.cancel()
      await pause(wait * 1000)
      response = await tryGet()
    }
    if (!response.ok) {
      await response.body?.cancel()
      throw new Error('GitHub HTTP ' + response.status + ' for ' + path)
    }
    return response.json()
  }
  const repositories = []
  for (const project of projects.filter(item => item.visibility === 'public')) {
    if (!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(project.repository) ||
        project.repository.split('/').some(segment => ['.','..'].includes(segment))) throw new Error('Invalid repository name')
    const path = '/repos/' + project.repository
    const info = await get(path)
    if (info.private !== false || info.full_name?.toLowerCase() !== project.repository.toLowerCase()) {
      throw new Error('Repository no longer matches the public allowlist: ' + project.repository)
    }
    let release = null
    for (let page = 1; page <= 5; page++) {
      const items = await get(path + '/releases?per_page=30&page=' + page)
      if (!Array.isArray(items)) throw new Error('Unexpected release list')
      const current = items.find(item => item.draft === false && item.prerelease === false && item.published_at)
      if (current) {
        release = { tag: current.tag_name, url: current.html_url, publishedAt: current.published_at }
        break
      }
      if (items.length < 30) break
      if (page === 5) throw new Error('Public release page limit reached for ' + project.repository)
    }
    repositories.push({ id: project.id, repository: project.repository, url: info.html_url, archived: info.archived,
      stars: info.stargazers_count, license: info.license?.spdx_id ?? null, updatedAt: info.updated_at, release })
  }
  return checkedMetadata({ syncedAt: now().toISOString(), repositories },'GitHub public metadata')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw new Error('Pass one explicit local candidate output path outside the repository')
  const output = resolve(process.argv[2])
  const parent = await realpath(dirname(output))
  const rel = relative(await realpath(repoRoot),parent)
  if (!isAbsolute(rel) && !rel.startsWith('..' + sep)) throw new Error('Candidate must stay outside the repository')
  const manifest = JSON.parse(await readFile(manifestFile,'utf8'))
  if (manifest.review || manifest.schemaVersion !== 1) throw new Error('Expected compiled public manifest')
  const snapshot = await fetchPublicMetadata(manifest.projects)
  await writeManifest(output,snapshot)
  console.log('GitHub metadata candidate',snapshot.syncedAt,snapshot.repositories.length)
}
