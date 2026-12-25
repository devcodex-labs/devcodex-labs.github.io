import FounderJourney from './FounderJourney.js'
import { Art } from './Studio.js'

import { useEffect, useRef, type ReactNode } from 'react'
import type { CatalogItem, Founder, Portfolio } from '../../types/site.js'

type Props = {
  title: string
  founder: Founder
  portfolio: Portfolio
  projects: CatalogItem[]
  lang: 'en' | 'zh-CN'
  organization: string
}

function PortfolioSection({ id, title, description, children }: {
  id: string; title: string; description?: string; children: ReactNode
}) {
  return <section className="portfolio-section" id={id} tabIndex={-1} aria-labelledby={id + '-heading'}>
    <header className="portfolio-section-heading">
      <h2 id={id + '-heading'}>{title}</h2>
      {description && <p>{description}</p>}
    </header>
    <div className="portfolio-section-body">{children}</div>
  </section>
}

export default function AboutPortfolio({ title, founder, portfolio, projects, lang, organization }: Props) {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    // Hydration can replace the initial fragment target after the browser has positioned it.
    const target = document.getElementById(window.location.hash.slice(1))
    if (!target || !root.current?.contains(target) || window.scrollY !== 0) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ behavior: 'instant', block: 'start' })
  }, [])
  const t = (en: string, zh: string) => lang === 'en' ? en : zh
  if (portfolio.story) return <FounderJourney {...{title, founder, portfolio, projects, lang}} story={portfolio.story} />
  const prefix = t('', '/zh')
  const github = 'https://github.com/' + founder.github
  const projectById = new Map(projects.map(project => [project.id, project]))
  const caseById = new Map(portfolio.cases.map(source => [source.id, source]))
  const labels = {
    experience: t('Experience', '开发经历'),
    expertise: t('Capabilities', '技术能力'),
    cases: t('Commercial case studies', '商业工程案例'),
    work: t('Independent work', '独立研发作品'),
    practice: t('Engineering principles', '工程理念'),
    contact: t('Contact', '公开联系'),
  }
  const evidenceKinds = {
    implementation: t('Implementation reference', '实现参考'),
    contribution: t('Public contribution', '公开贡献'),
    release: t('Release record', '发布记录'),
  }
  const projectLink = (id: string) => {
    const project = projectById.get(id)
    return project && <a key={id} href={project.path}>{project.title}</a>
  }
  const caseLink = (id: string) => {
    const record = caseById.get(id)
    return record && <a key={id} href={'#case-' + id}>{record.title[lang]}</a>
  }

  return <article className="portfolio" aria-labelledby="portfolio-name" ref={root}>
    <header className="scene about" id="founder" tabIndex={-1}>
      <div className="intro">
        <h1 id="portfolio-name"><span className="stroke">{title}</span></h1>
        <p>{t('I’m '+founder.name+', an open-source developer, software architect and the independent developer behind DevCodex Labs.','我是 '+founder.name+'，开源开发者、软件架构师，也是 DevCodex Labs 的独立开发者。')}</p>
        <p>{t('I started writing software in ','从 ')}{Math.min(...portfolio.experience.map(x=>x.start))}{t('. I turn proven engineering practices into reusable infrastructure so the next project can build on what already works.',' 年开始做软件开发。我把成熟的工程实践转化为可复用的基础设施，让已经解决过的问题，不必在下一个项目中重新解决。')}</p>
        <div className="actions"><a className="ink-link" href={github}>GitHub ↗</a><a className="ink-link" href={prefix+'/projects/'}>{t('View projects','查看项目')} →</a></div>
      </div>
      <Art name="window"/>
    </header>
    <PortfolioSection id="experience" title={labels.experience}>
      <ol className="portfolio-timeline">
        {portfolio.experience.map(row => <li key={row.id} data-entry>
          <p className="portfolio-date">
            <time dateTime={String(row.start)}>{row.start}</time>{row.end === null
              ? t(' – present', ' 至今')
              : <>–<time dateTime={String(row.end)}>{row.end}</time></>}
          </p>
          <div className="portfolio-entry">
            <h3>{row.role[lang]}</h3>

            <details><summary>{row.context[lang]}</summary><p>{row.responsibility[lang]}</p>
            <p>{row.decision[lang]}</p>
            <p className="portfolio-impact">{row.impact[lang]}</p></details>
          </div>
        </li>)}
      </ol>
    </PortfolioSection>

    <nav className="portfolio-nav" aria-label={t('On this page','本页目录')}>{Object.entries(labels).map(([id,label])=><a key={id} href={'#'+id}>{label}</a>)}</nav>
    <details className="profile-details"><summary>{t("Background and highlights","个人简介与经历摘要")}</summary><p>{portfolio.profile[lang]}</p><ul>{portfolio.highlights.map(row=><li key={row.label.en}>{row.label[lang]} · {row.value[lang]}</li>)}</ul></details>
    <PortfolioSection id="expertise" title={labels.expertise}>
      <ul className="portfolio-capabilities">
        {portfolio.expertise.map(row => <li key={row.id} data-entry>
          <h3>{row.title[lang]}</h3>
          <p>{row.approach[lang]}</p>
          <div className="portfolio-links">{row.projects.map(projectLink)}{row.cases.map(caseLink)}</div>
        </li>)}
      </ul>
    </PortfolioSection>

    <PortfolioSection id="cases" title={labels.cases}>
      <div className="portfolio-case-list">
        {portfolio.cases.map(row => <article key={row.id} id={'case-' + row.id} tabIndex={-1} data-entry>
          <h3>{row.title[lang]}</h3>
          <p className="portfolio-context">{row.problem[lang]}</p>
          <dl className="portfolio-case-details">
            <div><dt>{t('My responsibilities', '承担职责')}</dt><dd>{row.responsibility[lang]}</dd></div>
            <div><dt>{t('Technical decisions', '关键决策')}</dt><dd>{row.decision[lang]}</dd></div>
            <div><dt>{t('Engineering value', '工程价值')}</dt><dd>{row.impact[lang]}</dd></div>
          </dl>
        </article>)}
      </div>
    </PortfolioSection>

    <PortfolioSection id="work" title={labels.work}
      description={portfolio.visibility === 'public'
        ? t('Commits and releases link to specific contributions. Design descriptions refer to each project’s documented behavior.', '提交与发布记录对应具体的个人贡献，技术设计以各项目的公开文档为据。')
        : t('Roles are described from my résumé. Linked commits, releases and pinned sources support the specific contributions or design details they document.', '职责来自本人履历；提交、发布记录与固定版本文档分别支持链接所指的具体贡献或实现细节。')}>
      <div className="portfolio-work-list">
        {portfolio.work.map(row => {
          const project = projectById.get(row.project)
          if (!project) return null
          return <article key={row.project} data-entry>
            <h3><a href={project.path}>{project.title} <span aria-hidden="true">→</span></a></h3>
            <p className="portfolio-role">{row.role[lang]}</p>
            <p>{row.tradeoff[lang]}</p>
            <ul className="portfolio-evidence">
              {row.evidence.map(source => <li key={source.url}>
                <span>{evidenceKinds[source.kind]}</span> <a href={source.url}>{source.label[lang]} ↗</a>
              </li>)}
            </ul>
          </article>
        })}
      </div>
    </PortfolioSection>

    <PortfolioSection id="practice" title={labels.practice}>
      <ul className="portfolio-principles">
        {portfolio.principles.map(row => <li key={row.id} data-entry>
          <h3>{row.title[lang]}</h3><p>{row.description[lang]}</p>
        </li>)}
      </ul>
    </PortfolioSection>

    <PortfolioSection id="contact" title={labels.contact}>
      <div className="portfolio-links portfolio-contact">
        <a href={github}>@{founder.github} ↗</a>
        <a href={organization}>DevCodex Labs GitHub ↗</a>
        <a href={prefix + '/projects/'}>{t('Project catalog', '项目目录')} →</a>
        <a href={prefix + '/blog/'}>{t('Engineering notes', '工程笔记')} →</a>
      </div>
    </PortfolioSection>
  </article>
}
