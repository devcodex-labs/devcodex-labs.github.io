
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstat, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [directory, source, tree, mode] = process.argv.slice(2)
assert.match(source, /^[a-f0-9]{40}$/)
assert.match(tree, /^[a-f0-9]{40}$/)
assert(['out','legacy-out'].includes(directory) && ['release','restore-legacy'].includes(mode))
assert((await lstat(directory)).isDirectory())
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const marker = { source, tree, mode }
await writeFile(join(directory,'release.json'), JSON.stringify(marker,null,2)+'\n', { flag:'wx' })

const rows = []
async function walk(path = '') {
  for (const entry of await readdir(join(directory,path),{withFileTypes:true})) {
    const relative = path ? path + '/' + entry.name : entry.name
    assert(!entry.name.startsWith('.') || relative === '.nojekyll', 'Unexpected hidden release path: ' + relative)
    if (entry.isDirectory()) { await walk(relative); continue }
    assert(entry.isFile(), 'Release requires ordinary files: ' + relative)
    const bytes = await readFile(join(directory,relative))
    rows.push({ file: relative, bytes: bytes.length, sha256: digest(bytes) })
  }
}
await walk()
rows.sort((a,b) => a.file < b.file ? -1 : a.file > b.file ? 1 : 0)
assert(rows.some(row=>row.file === 'index.html'))
console.log(JSON.stringify({ ...marker, files: rows, bytes: rows.reduce((total,row)=>total+row.bytes,0),
  digest: digest(JSON.stringify(rows)) },null,2))
