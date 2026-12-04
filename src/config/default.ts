import type { VextUserConfig } from 'vextjs'

export default {
  host: '127.0.0.1',
  adapter: 'native',
  rateLimit: { enabled: false },
  openapi: { enabled: false },
  frontend: {
    enabled: true,
    framework: 'react',
    publicDir: 'public',
    publicPath: '/',
    render: { streaming: 'buffered' },
    i18n: { enabled: true, defaultLocale: 'en-US', inject: 'all', clientLoad: 'current' },
    seo: {
      enabled: false,
      publicOrigin: 'https://devcodex-labs.github.io',
      sitemap: false,
      robots: false,
    },
  },
} satisfies VextUserConfig
