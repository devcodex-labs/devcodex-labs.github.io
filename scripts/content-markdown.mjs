import { parseDocument } from 'yaml'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkRehype from 'remark-rehype'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import rehypeStringify from 'rehype-stringify'

export function frontMatter(source, file) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) throw new Error(file + ': missing front matter')
  const parsed = parseDocument(match[1], { schema: 'core', uniqueKeys: true })
  if (parsed.errors.length || parsed.warnings.length) throw new Error(file + ': invalid front matter: ' + [...parsed.errors, ...parsed.warnings][0])
  return { data: parsed.toJS({ maxAliasCount: 0 }), body: match[2] }
}

function text(node) {
  return node.value ?? (node.alt || (node.children ?? []).map(text).join(''))
}

function walk(node, visit) {
  visit(node)
  for (const child of node.children ?? []) walk(child, visit)
}

const sanitizeSchema = {
  ...defaultSchema,
  attributes: { ...defaultSchema.attributes,
    code: [['className', /^language-[a-z0-9_+-]+$/, 'math-inline', 'math-display']],
  },
}

export async function markdown(source, file, { project = false } = {}) {
  const headings = [], urls = [], used = new Set(), plain = []
  let projectSummary = '', lead = false
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkMath)
    .use(() => tree => {
      if (project) {
        const paragraph = tree.children.find(node => node.type === 'paragraph' && text(node).trim())
        projectSummary = paragraph ? text(paragraph).replace(/\s+/g,' ').trim() : ''
        lead = Boolean(paragraph && paragraph === tree.children[0])
      }
      walk(tree, node => {
        if (node.type === 'html') throw new Error(file + ': raw HTML is forbidden')
        if (node.type === 'code' && node.lang === 'mermaid') {
          if (!/^(?:flowchart|graph|sequenceDiagram|stateDiagram-v2|classDiagram|erDiagram)\b/.test(node.value) ||
              node.value.length > 8000 || /[<]|%%\{|https?:|(?:^|\n)\s*(?:click|link|links|style|classDef)\b|^---/i.test(node.value)) {
            throw new Error(file + ': Mermaid diagrams must use the approved static syntax')
          }
        }
        if (['link','image','definition'].includes(node.type)) {
          const image = node.type === 'image'
          const url = node.url
          if (/[\u0000-\u0020\\%]/.test(url) || /(^|\/)\.{1,2}(\/|$)/.test(url) || url.startsWith('//')) {
            throw new Error(file + ': unsafe URL ' + url)
          }
          if (image ? !url.startsWith('/assets/content/') : !/^(?:https:\/\/|\/(?!\/)|#)/.test(url)) {
            throw new Error(file + ': unsupported ' + (image ? 'image' : 'link') + ' URL ' + url)
          }
          urls.push({ url, image })
        }
        if (['text','code','inlineCode'].includes(node.type)) plain.push(node.value)
        if (node.type !== 'heading') return
        const title = text(node).trim()
        const slug = 'section-' + (title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'') || 'heading')
        let anchor = slug
        for (let n = 2; used.has(anchor); n++) anchor = slug + '-' + n
        used.add(anchor)
        node.data = { hProperties: { id: anchor } }
        if ([2,3].includes(node.depth)) headings.push({ id: 'user-content-' + anchor, title, level: node.depth })
      })
    })
    .use(remarkRehype, { clobberPrefix: '' })
    .use(() => tree => {
      walk(tree, node => {
        if (node.tagName === 'img' && !String(node.properties?.src).startsWith('/assets/content/')) {
          throw new Error(file + ': require approved local image')
        }
        if (node.tagName === 'a' && ('dataFootnoteRef' in node.properties || 'dataFootnoteBackref' in node.properties)) {
          node.properties.href = '#user-content-' + node.properties.href.slice(1)
        }
      })
    })
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeKatex, { output: 'mathml', trust: false, strict: 'error', maxExpand: 100, maxSize: 10 })
    .use(rehypeHighlight, { plainText: ['mermaid','math','plaintext'], detect: false })
    .use(rehypeStringify)
  const result = await processor.process(source)
  if (result.messages.length) throw new Error(file + ': ' + String(result.messages[0]))
  const bodyText = plain.join(' ')
  if (!bodyText.trim()) throw new Error(file + ': empty Markdown')
  const han = bodyText.match(/\p{Script=Han}/gu)?.length ?? 0
  const words = bodyText.replace(/\p{Script=Han}/gu, ' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0
  const rendered = String(result)
  // The renderer emits the sanitized first top-level paragraph before other blocks.
  const leadHtml = lead ? rendered.match(/^<p>[\s\S]*?<\/p>(?=\n|$)/)?.[0] : undefined
  const html = leadHtml ? rendered.slice(leadHtml.length).trimStart() : rendered
  return { html, ...(project && { projectSummary, leadHtml }), text: bodyText, headings, anchors: [...used].map(id => 'user-content-' + id),
    minutes: Math.max(1, Math.ceil(han / 350 + words / 220)), urls }
}
