import { useEffect, useId, useRef } from 'react'
import type { SitePage } from '../../types/site.js'

export default function ArticleBody({ document }: { document: NonNullable<SitePage['document']> }) {
  const body = useRef<HTMLElement>(null)
  const id = useId().replace(/[^a-z0-9]/gi, '')
  useEffect(() => {
    const diagrams = [...(body.current?.querySelectorAll<HTMLElement>('pre > code.language-mermaid') ?? [])]
    if (!diagrams.length) return
    let cancelled = false
    async function draw() {
      const { default: mermaid } = await import('mermaid')
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', htmlLabels: false, maxTextSize: 8000, maxEdges: 100 })
      for (const [index, source] of diagrams.entries()) {
        if (cancelled) break
        try {
          const result = await mermaid.render('diagram-' + id + '-' + index, source.textContent ?? '')
          if (cancelled) break
          const picture = window.document.createElement('figure')
          picture.className = 'article-diagram'
          picture.innerHTML = result.svg
          source.parentElement?.before(picture)
        } catch {
          // Keep the readable source if this browser cannot render the diagram.
        }
      }
    }
    void draw().catch(() => {})
    return () => { cancelled = true; body.current?.querySelectorAll('.article-diagram').forEach(element => element.remove()) }
  }, [document.html, id])
  return <article ref={body} dangerouslySetInnerHTML={{ __html: document.html }} />
}
