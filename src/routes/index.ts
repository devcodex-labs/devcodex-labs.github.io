import { defineRoutes, type VextPublicResponse, type VextJsonValue } from 'vextjs'
import type ContentService from '../services/content.js'
import { publicOrigin, type SitePage } from '../types/site.js'

const missing: SitePage = {
  locale: 'en-US',
  title: 'Page not found',
  description: 'The requested page could not be found.',
}

function send(content: ContentService, res: VextPublicResponse, pathname: string) {
  const page = content.page(pathname)
  const links: Record<string, string>[] = []
  if (page) {
    links.push({ rel: 'canonical', href: publicOrigin + pathname })
    if (page.alternate) {
      const chinese = page.locale === 'zh-CN'
      links.push(
        { rel: 'alternate', hreflang: 'en', href: publicOrigin + (chinese ? page.alternate : pathname) },
        { rel: 'alternate', hreflang: 'zh-CN', href: publicOrigin + (chinese ? pathname : page.alternate) },
      )
    }
  }
  const data = page ?? missing
  const publication = page && !page.view?.review && process.env.DEVCODEX_PUBLICATION === '1'
  const title = data.seoTitle ?? data.title
  const founder = page?.view?.founder
  const post = page?.view?.post
  const jsonLd: VextJsonValue | undefined = !page || page.view?.review ? undefined : page.kind==='home' ? {
    '@context':'https://schema.org', '@type':'Organization', name:page.view?.name ?? title, url:publicOrigin+'/',
  } : page.kind==='about' && founder ? {
    '@context':'https://schema.org', '@type':'Person', name:founder.name, url:publicOrigin+pathname,
    sameAs:'https://github.com/'+founder.github, ...(founder.avatar && { image:publicOrigin+founder.avatar }),
  } : page.kind==='post' && founder && post?.publishedAt ? {
    '@context':'https://schema.org', '@type':'BlogPosting', headline:page.title, inLanguage:page.locale,
    url:publicOrigin+pathname, datePublished:post.publishedAt, ...(post.updatedAt && { dateModified:post.updatedAt }),
    author:{ '@type':'Person', name:founder.name, url:'https://github.com/'+founder.github },
  } : undefined
  if (page && ['home','blog','post'].includes(page.kind ?? '')) {
    links.push({ rel:'alternate', type:'application/rss+xml', href:publicOrigin+(page.locale==='zh-CN'?'/zh':'')+'/rss.xml' })
  }
  return res.render('index', { ...data }, {
    status: page ? 200 : 404,
    locale: data.locale,
    head: { title, description: data.description, meta: { robots: publication ? 'index, follow' : 'noindex, nofollow' }, links },
    ...(page && { seo: {
      openGraph: {
        title, description:page.description, url:publicOrigin+pathname,
        type:page.kind==='post'?'article':'website', locale:page.locale.replace('-','_'),
        siteName:page.view?.name ?? 'DevCodex Labs',
        ...(page.kind==='about' && founder?.avatar && { images:[publicOrigin+founder.avatar] }),
      },
      twitter:{card:'summary',title,description:page.description},
      ...(jsonLd && { jsonLd }),
    } }),
  })
}

export default defineRoutes(app => {
  app.get('/', {}, (_req, res) => send(app.services.content, res, '/'))
  app.get('/projects', {}, (_req, res) => send(app.services.content, res, '/projects/'))
  app.get('/ecosystem', {}, (_req, res) => send(app.services.content, res, '/ecosystem/'))
  app.get('/blog', {}, (_req, res) => send(app.services.content, res, '/blog/'))
  app.get('/about', {}, (_req, res) => send(app.services.content, res, '/about/'))
  app.get('/docs', {}, (_req, res) => send(app.services.content, res, '/docs/'))
  app.get('/projects/:slug', {}, (req, res) => send(app.services.content, res, '/projects/' + req.params.slug + '/'))
  app.get('/blog/category/:id', {}, (req, res) => send(app.services.content, res, '/blog/category/' + req.params.id + '/'))
  app.get('/blog/tag/:id', {}, (req, res) => send(app.services.content, res, '/blog/tag/' + req.params.id + '/'))
  app.get('/blog/series/:id', {}, (req, res) => send(app.services.content, res, '/blog/series/' + req.params.id + '/'))
  app.get('/blog/:slug', {}, (req, res) => send(app.services.content, res, '/blog/' + req.params.slug + '/'))
  app.get('/zh', {}, (_req, res) => send(app.services.content, res, '/zh/'))
  app.get('/zh/projects', {}, (_req, res) => send(app.services.content, res, '/zh/projects/'))
  app.get('/zh/ecosystem', {}, (_req, res) => send(app.services.content, res, '/zh/ecosystem/'))
  app.get('/zh/blog', {}, (_req, res) => send(app.services.content, res, '/zh/blog/'))
  app.get('/zh/about', {}, (_req, res) => send(app.services.content, res, '/zh/about/'))
  app.get('/zh/docs', {}, (_req, res) => send(app.services.content, res, '/zh/docs/'))
  app.get('/zh/projects/:slug', {}, (req, res) => send(app.services.content, res, '/zh/projects/' + req.params.slug + '/'))
  app.get('/zh/blog/category/:id', {}, (req, res) => send(app.services.content, res, '/zh/blog/category/' + req.params.id + '/'))
  app.get('/zh/blog/tag/:id', {}, (req, res) => send(app.services.content, res, '/zh/blog/tag/' + req.params.id + '/'))
  app.get('/zh/blog/series/:id', {}, (req, res) => send(app.services.content, res, '/zh/blog/series/' + req.params.id + '/'))
  app.get('/zh/blog/:slug', {}, (req, res) => send(app.services.content, res, '/zh/blog/' + req.params.slug + '/'))
  app.get('/404', {}, (_req, res) => send(app.services.content, res, '/404/'))
})
