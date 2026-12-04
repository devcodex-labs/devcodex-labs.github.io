import { defineRoutes, type VextPublicResponse } from 'vextjs'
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
  return res.render('index', { ...data }, {
    status: page ? 200 : 404,
    locale: data.locale,
    head: { title: data.seoTitle ?? data.title, description: data.description, meta: { robots: 'noindex, nofollow' }, links },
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
