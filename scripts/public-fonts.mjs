import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lstat, readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function fontFiles(root) {
  const prefix = 'assets/fonts/'
  const folder = join(root,prefix)
  assert((await lstat(folder)).isDirectory(),'Expected local fonts directory')
  const read = async file => {
    const path = join(folder,file)
    assert((await lstat(path)).isFile(),'Expected a regular font file: '+file)
    return readFile(path)
  }
  const sha = bytes => createHash('sha256').update(bytes).digest('hex')
  const { fonts } = JSON.parse(await read('sources.json'))
  assert.deepEqual(fonts.map(row=>row.id),['noto-sans-sc','jetbrains-mono'])
  const css = await read('fonts.css')
  const urls = [...css.toString('utf8').matchAll(/url\(([^)]+)\)/g)].map(match=>match[1])
  const files = new Map([[prefix+'fonts.css',css]])
  const fontsUsed = []
  for (const family of fonts) {
    assert.equal(family.licenseFile,family.id+'-OFL.txt')
    const license = await read(family.licenseFile)
    assert.equal(sha(license),family.licenseHash,family.licenseFile)
    files.set(prefix+family.licenseFile,license)
    for (const font of family.files) {
      assert.match(font.file,/^(?:noto-sans-sc|jetbrains-mono)-[1-9][0-9]*\.woff2$/)
      assert(font.file.startsWith(family.id+'-'))
      const bytes = await read(font.file)
      assert.equal(bytes.toString('ascii',0,4),'wOF2',font.file)
      assert.equal(sha(bytes),font.sha256,font.file)
      const target = prefix+font.file
      assert(!files.has(target),'Duplicate font: '+target)
      files.set(target,bytes)
      fontsUsed.push('/'+target)
    }
  }
  assert.deepEqual([...new Set(urls)].sort(),fontsUsed.sort(),'Font CSS must use exactly the local approved files')
  return files
}
