import { defineRoutes, type VextPublicResponse } from 'vextjs'
import { publicOrigin, type SitePage } from '../types/site.js'

const missing: SitePage = {
  locale: 'en-US',
  title: 'Page not found',
  description: 'The requested page could not be found.',
}

function render(res: VextPublicResponse, page: SitePage, pathname?: string) {
  const links: Record<string, string>[] = []
  if (pathname && page.alternate) {
    const chinese = page.locale === 'zh-CN'
    links.push(
      { rel: 'canonical', href: publicOrigin + pathname },
      { rel: 'alternate', hreflang: 'en', href: publicOrigin + (chinese ? page.alternate : pathname) },
      { rel: 'alternate', hreflang: 'zh-CN', href: publicOrigin + (chinese ? pathname : page.alternate) },
    )
  }

  return res.render('index', { ...page }, {
    status: pathname ? 200 : 404,
    locale: page.locale,
    head: { title: page.title, description: page.description, meta: { robots: 'noindex, nofollow' }, links },
  })
}

export default defineRoutes(app => {
  app.get('/', {}, (_req, res) => render(res, {
    locale: 'en-US',
    title: 'DevCodex Labs',
    description: 'Open source projects from DevCodex Labs.',
    alternate: '/zh/',
  }, '/'))

  app.get('/zh', {}, (_req, res) => render(res, {
    locale: 'zh-CN',
    title: 'DevCodex Labs',
    description: 'DevCodex Labs 的开源项目。',
    alternate: '/',
  }, '/zh/'))

  app.get('/preview/:slug', {}, (req, res) => {
    const slug = req.params.slug
    if (process.env.DEVCODEX_SSR_SMOKE !== '1' || (slug !== 'alpha' && slug !== 'beta')) {
      return render(res, missing)
    }
    const zh = slug === 'beta'
    return render(res, {
      locale: zh ? 'zh-CN' : 'en-US',
      title: `T01 smoke fixture: ${slug}`,
      description: zh ? '仅用于回环验证。' : 'For loopback checks only.',
      alternate: zh ? '/preview/alpha/' : '/preview/beta/',
    }, `/preview/${slug}/`)
  })

  app.get('/404', {}, (_req, res) => render(res, missing))
})
