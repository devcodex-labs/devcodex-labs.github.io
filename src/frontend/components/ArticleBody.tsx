import { useEffect, useId, useRef } from 'react'
import type { SitePage } from '../../types/site.js'

export default function ArticleBody({ document, zh, compactCopy = false }: { document: NonNullable<SitePage['document']>; zh: boolean; compactCopy?: boolean }) {
  const body = useRef<HTMLElement>(null)
  const id = useId().replace(/[^a-z0-9]/gi, '')
  useEffect(() => {
    const blocks = [...(body.current?.querySelectorAll<HTMLElement>('pre > code') ?? [])]
    const controls = blocks.map(code => {
      const button = window.document.createElement('button')
      button.type = 'button'
      button.className = 'copy-code'
      const label = zh ? '复制代码' : 'Copy code'
      button.textContent = compactCopy ? (zh ? '复制' : 'Copy') : label
      if (compactCopy) button.setAttribute('aria-label', label)
      button.setAttribute('aria-live', 'polite')
      button.onclick = async () => {
        button.removeAttribute('aria-label')
        try {
          await navigator.clipboard.writeText(code.textContent ?? '')
          button.textContent = zh ? '已复制' : 'Copied'
        } catch {
          button.textContent = zh ? '无法复制' : 'Copy unavailable'
        }
      }
      code.parentElement?.before(button)
      return button
    })
    const diagrams = [...(body.current?.querySelectorAll<HTMLElement>('pre > code.language-mermaid') ?? [])]
    if (!diagrams.length) return () => controls.forEach(button => button.remove())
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
    const element = body.current
    return () => {
      cancelled = true
      controls.forEach(button => button.remove())
      element?.querySelectorAll('.article-diagram').forEach(figure => figure.remove())
    }
  }, [compactCopy, document.html, id, zh])
  return <article ref={body} dangerouslySetInnerHTML={{ __html: document.html }} />
}
