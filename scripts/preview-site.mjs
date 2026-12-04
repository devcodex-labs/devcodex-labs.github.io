import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile, readdir } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readCandidateToken } from './candidate-state.mjs'

const unavailable = 'No current preview candidate. Run npm run verify successfully and open a fresh preview.'

export async function previewSite() {
  const token = await readCandidateToken()
  if (!token) throw new Error(unavailable)
  return serveCandidate(fileURLToPath(new URL('../out/', import.meta.url)), async () => (await readCandidateToken()) === token)
}

export async function serveCandidate(root, isCurrent = async () => true) {
  const files = new Set((await readdir(root, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/')))
  const missing = await readFile(join(root, '404.html'))
  const mimes = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
    '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
  }

  const server = createServer(async (req, res) => {
    if (!await isCurrent().catch(() => false)) {
      res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' })
        .end(req.method === 'HEAD' ? undefined : unavailable)
      return
    }
    const pathname = req.url?.split('?')[0]
    if (!pathname || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { allow: 'GET, HEAD' }).end()
      return
    }
    if (!pathname.endsWith('/') && files.has(pathname.slice(1) + '/index.html')) {
      res.writeHead(301, { location: pathname + '/' }).end()
      return
    }
    const file = pathname.slice(1) + (pathname.endsWith('/') ? 'index.html' : '')
    const mime = file.endsWith('rss.xml') ? 'application/rss+xml; charset=utf-8' : mimes[extname(file).toLowerCase()]
    if (!files.has(file) || !mime) {
      res.writeHead(404, { 'content-type': mimes['.html'] }).end(req.method === 'HEAD' ? undefined : missing)
      return
    }
    try {
      const body = await readFile(join(root, file))
      res.writeHead(200, { 'content-type': mime }).end(req.method === 'HEAD' ? undefined : body)
    } catch {
      res.writeHead(500).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return { server, origin: 'http://127.0.0.1:' + server.address().port }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { server, origin } = await previewSite()
  console.log(origin)
  process.on('SIGTERM', () => server.close())
  if (process.connected) {
    process.on('message', message => {
      if (message === 'shutdown') server.close(() => process.disconnect())
    })
  }
}
