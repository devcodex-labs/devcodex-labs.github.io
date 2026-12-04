// Read-only drift check. Reconcile differences by reviewing the live project
// URLs and updating the frozen inventory, then rebuild the candidate.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const frozen = JSON.parse(await readFile(new URL('./protected-pages.json', import.meta.url), 'utf8'))
const current = new Map()
const site = new URL(frozen.origin)
let next = frozen.inventory
while (next) {
  const response = await fetch(next, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) })
  assert(response.ok, 'GitHub public repository inventory unavailable: ' + response.status)
  const repositories = await response.json()
  assert(Array.isArray(repositories), 'Unexpected GitHub inventory response')
  for (const repo of repositories) {
    if (repo.name.toLowerCase() === site.hostname) continue
    if (repo.has_pages) current.set(repo.name.toLowerCase(), repo.name)
    if (!repo.homepage) continue
    let homepage
    try { homepage = new URL(repo.homepage) } catch { continue }
    const prefix = homepage.pathname.split('/')[1]
    if (homepage.origin === site.origin && prefix) current.set(prefix.toLowerCase(), prefix)
  }
  next = response.headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1]
  if (next) assert.equal(new URL(next).origin, 'https://api.github.com')
}

const keys = new Set(Object.keys(frozen.projects).map(name => name.toLowerCase()))
const additions = [...current].filter(([key]) => !keys.has(key)).map(([, name]) => name)
assert.equal(additions.length, 0, 'Review and reserve new Pages paths: ' + additions.join(', '))
for (const [name, record] of Object.entries(frozen.projects)) {
  const url = new URL('/' + name + '/', site)
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) })
  await response.body?.cancel()
  assert.equal(response.status, record.status, 'Review changed Pages status for ' + url)
  console.log(response.status, url.href)
}
console.log('All current project paths are reserved. Frozen entries remain protected.')
