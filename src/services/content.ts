import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { SitePage } from '../types/site.js'

export default class ContentService {
  #pages: ReadonlyMap<string, SitePage>

  constructor() {
    const path = resolve(process.env.DEVCODEX_MANIFEST ?? '.site-content/manifest.json')
    const manifest = JSON.parse(readFileSync(path, 'utf8')) as { schemaVersion: number; pages: (SitePage & { path: string })[] }
    if (manifest.schemaVersion !== 1) throw new Error('Unsupported content manifest')
    this.#pages = new Map(manifest.pages.map(page => [page.path, page]))
  }

  page(path: string): SitePage | undefined {
    return this.#pages.get(path)
  }
}
