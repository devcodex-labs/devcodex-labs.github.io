import { execFileSync } from 'node:child_process'
import { realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileContent, writeManifest } from './compile-content.mjs'

const repo = await realpath(fileURLToPath(new URL('../',import.meta.url)))
if (process.argv.length !== 3) throw new Error('Usage: node scripts/review-content.mjs <private-review-directory>')
const dir = await realpath(process.argv[2])
const rel = relative(repo,dir)
if (!isAbsolute(rel) && !rel.startsWith('..' + sep)) throw new Error('Review directory must stay outside the checkout')
const content = await compileContent({ content: join(dir,'content'), assetsRoot: join(dir,'assets/content'), review: true })
const manifest = join(dir,'manifest.json')
await writeManifest(manifest,content)
execFileSync(process.execPath,[join(repo,'scripts/export-site.mjs')],{
  cwd: repo, stdio: 'inherit', env: { ...process.env, DEVCODEX_REVIEW_DIR:dir, DEVCODEX_MANIFEST:manifest },
})
console.log('Private, noindex review:',join(dir,'out'))
