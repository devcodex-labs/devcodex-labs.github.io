import type { MouseEvent } from 'react'
import ThemeControl from '../components/ThemeControl.js'
import ArticleBody from '../components/ArticleBody.js'
import type { SitePage } from '../../types/site.js'

function focusMain(event: MouseEvent<HTMLAnchorElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const main = document.getElementById('main')
  if (!main) return

  // Keep the native anchor as the fallback when JS is unavailable. Focusing
  // directly avoids a fragment history event in Vext's browser runtime.
  event.preventDefault()
  main.focus()
}

export default function FoundationPage({ locale, title, description, alternate, document: article }: SitePage) {
  const chinese = locale === 'zh-CN'

  return (
    <>
      <a className="skip-link" href="#main" onClick={focusMain}>{chinese ? '跳到正文' : 'Skip to content'}</a>
      <header className="site-header">
        <a href={chinese ? '/zh/' : '/'}>DevCodex Labs</a>
        <nav aria-label={chinese ? '页面设置' : 'Page preferences'}>
          {alternate && <a href={alternate} lang={chinese ? 'en-US' : 'zh-CN'}>{chinese ? 'English' : '中文'}</a>}
          <ThemeControl label={chinese ? '浅色主题' : 'Light theme'} />
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="gradient-surface introduction">
          <h1>{title}</h1>
          {!article && <p>{description}</p>}
        </section>
        {article && <ArticleBody document={article} />}
      </main>
    </>
  )
}
