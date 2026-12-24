import { lstat,readFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const illustrations = ['desk','tools','drawing','books','watch','window']
const symbols = ['coffee','mark','vextjs','codex-bridge','monsqlize','schema-dsl','capability-graph','intent-runtime']
export async function studioFiles(root) {
  const files = new Map()
  for (const dir of ['assets','assets/studio']) assert((await lstat(join(root,dir))).isDirectory(),dir)
  for (const key of [...illustrations,...illustrations.map(name=>name+'-sm'),...symbols]) {
    const file = 'assets/studio/'+key+'.webp'
    const path = join(root,file)
    const stat = await lstat(path)
    assert(stat.isFile() && stat.size <= (key.endsWith('-sm') ? 180 : 350)*1024,file)
    const bytes = await readFile(path)
    assert.equal(bytes.toString('ascii',8,12),'WEBP',file)
    files.set(file,bytes)
  }
  return files
}
