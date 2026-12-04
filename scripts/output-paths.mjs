import { readFileSync } from 'node:fs'

const { projects } = JSON.parse(readFileSync(new URL('./protected-pages.json', import.meta.url), 'utf8'))
export const protectedPrefixes = Object.freeze(Object.keys(projects))

export function validateOutputPaths(files, reserved = protectedPrefixes) {
  const protectedNames = new Set(reserved.map(name => name.toLowerCase()))
  const entries = new Map()

  for (const file of files) {
    const segments = file.split('/')
    for (const segment of segments) {
      if (segment === '.nojekyll' && segments.length === 1) continue
      if (!/^[a-z0-9][a-z0-9._-]*$/i.test(segment) || segment.endsWith('.') ||
          /^(?:aux|con|nul|prn|com[0-9]|lpt[0-9])(?:\.|$)/i.test(segment)) {
        throw new Error('Unsafe output path: ' + file)
      }
    }
    if (protectedNames.has(segments[0].toLowerCase())) {
      throw new Error('Protected project path: ' + file)
    }

    for (let length = 1; length <= segments.length; length++) {
      const path = segments.slice(0, length).join('/')
      const key = path.toLowerCase()
      const directory = length < segments.length
      const existing = entries.get(key)
      if (existing && (!directory || !existing.directory || existing.path !== path)) {
        throw new Error('Output path collision: ' + file)
      }
      entries.set(key, { path, directory })
    }
  }
}
