import { ProjectIcon } from './Studio.js'
import { WorkflowDiagram } from './WorkflowDiagram.js'
import { Fragment, useEffect } from 'react'
import type { CatalogItem, Founder, FounderStory, Portfolio } from '../../types/site.js'
import { ExperimentDrawing, FrameworkDrawing } from './FounderArt.js'

type Props = {
  lang: 'en' | 'zh-CN'
  founder: Founder
  portfolio: Portfolio
  story: FounderStory
  projects: CatalogItem[]
}

const resources = {
  'train-your-own-voice': ['train-your-own-voice', 'train-your-own-voice-model'],
  fooocus: ['fooocus', 'fooocus_models', 'jupyter'],
}
const aliases = new Map(Object.entries({
  now: 'building', experience: 'career', expertise: 'work', cases: 'practice', journey: 'story', opensource: 'work',
}))

function followFragment() {
  const id = location.hash.slice(1)
  if (!id) return
  const target = document.getElementById(aliases.get(id) ?? id)
  if (!target) return
  const details = target.closest('details')
  if (details) details.open = true
  if (details || aliases.has(id) || !window.scrollY) target.scrollIntoView({behavior:'instant'})
}

export default function FounderJourney({lang, portfolio, story, founder, projects}: Props) {
  const t = (en: string, zh: string) => lang === 'en' ? en : zh
  const root = t('/', '/zh/')
  const byId = new Map(projects.map(p => [p.id, p]))
  const personal = t('Open source & independent work','开源与独立研发')
  const professional = t('Professional work','职业与创业')
  const social = <>
    <a className="ink" href={'https://github.com/'+founder.github}>GitHub ↗</a>
    <a className="ink" href="https://x.com/rockyshi_93">X ↗</a>
  </>
  const tag = (number:string, label:string) =>
    <div className="tag"><i aria-hidden="true">{number}</i>{label}</div>
  useEffect(() => {
    followFragment()
    window.addEventListener('hashchange', followFragment)
    return () => window.removeEventListener('hashchange', followFragment)
  }, [])

  return <article className="founder-journey" aria-labelledby="portfolio-name">
    <header className="cover" id="founder">
      <div className="bio">
        <div className="byline"><b/>{t('Founder of DevCodex Labs','DevCodex Labs 创始人')}</div>
        <h1 id="portfolio-name">{story.displayName}</h1>
        <h2>{portfolio.profile[lang]}</h2>
        <p>{portfolio.headline[lang]}</p>
        <div className="cta">
          <a className="ink" href="#building">{t('Current work ↓','当前研发 ↓')}</a>
          <a className="ink" href="#story">{t('My story ↓','研发历程 ↓')}</a>{social}
        </div>
      </div>
      <div className="windowart"><img src="/assets/studio/window.webp" alt="" style={{aspectRatio:"830/524"}} loading="eager"/></div>
    </header>
    <nav className="years" aria-label={t('Milestones','关键年份')}>
      {story.milestones.map(row => <a key={row.year} className={row.target==='ai-2026' ? 'year26' : undefined} href={'#'+row.target}><b>{row.year}</b><span>{row.label[lang]}</span></a>)}
    </nav>
    <section className="chapter" id="building">
      {tag('01',t('Currently building','当前重点研发'))}
      <div className="fk-show">
        <div>
          <h2>FlowKit <small>{t('V2 in redesign','V2 重构中')}</small></h2>
          {story.focus.map(row => <p key={row.en}>{row[lang]}</p>)}
          <a className="ink" href={root+'projects/flowkit/'}>{t('Explore the redesign →','查看研发方向 →')}</a>
        </div>
        <WorkflowDiagram zh={lang==='zh-CN'} scenario="release"/>
      </div>
    </section>
    <section className="chapter" id="work">
      {tag('02',t('Published open-source projects','已发布的开源项目'))}
      <div className="titlepair"><h2>{t('Selected projects','代表作品')}</h2>
        <a className="ink" href={root+'projects/'}>{t('All projects →','全部项目 →')}</a>
      </div>
      <div className="works">{story.selected.map(row => {
        const project = byId.get(row.project)
        return project && <a className="work" id={row.project} key={row.project} href={project.path}>
          <ProjectIcon id={row.project}/><h3>{project.title}</h3><p>{row.summary[lang]}</p><span>↗</span>
        </a>
      })}</div>
    </section>
    <section className="chapter stories" id="story">
      {tag('03',t('Behind the projects','研发历程'))}
      <h2>{t('The stories behind my work','框架、AI 与我的研发历程')}</h2>
      <div className="lead story-part">
        <div id="case-nodecloud"><h3>{story.question[lang]}</h3><p>{story.lead[lang]}</p><p>{story.feature[lang]}</p></div>
        <figure id="framework">
          <figcaption className="figtitle">FIG. 02 <span>FRAMEWORK EVOLUTION</span></figcaption>
          <FrameworkDrawing/>
          <div className="legend">
            <a href="https://huggingface.co/shihuojian/nodecloud">NodeCloud<small>{t('Low-code platform','低代码平台')}</small></a>
            <a href="https://github.com/devcodex-labs/ndsk">ndsk<small>{t('First framework','框架初版')}</small></a>
            <a href={root+'projects/vextjs/'}>VextJS<small>{t('Full-stack framework','全栈框架')}</small></a>
          </div>
        </figure>
      </div>
      <details className="history">
        <summary>{t('Early work and framework history','展开早期项目与框架演进')}<span>2015 — 2026</span></summary>
        <div className="more">
          {story.journey.map(row => <p key={row.en}>{row[lang]}</p>)}
          <div className="rlinks">
            <a href="https://gitee.com/shihuojian/projects?state=public">{t('Early projects','早期项目')} ↗</a>
            <a href="https://huggingface.co/shihuojian/nodecloud">NodeCloud ↗</a>
            <a href="https://github.com/devcodex-labs/ndsk">{t('ndsk archive','ndsk 归档')} ↗</a>
            <a href="https://github.com/hapijs/hapi.dev/pull/542">{t('hapi listing','hapi 收录记录')} ↗</a>
            <a href={root+'projects/vextjs/'}>VextJS ↗</a>
            <a href={root+'blog/one-route/'}>{t('Routing notes','路由设计笔记')} ↗</a>
          </div>
        </div>
      </details>
      <div id="experiments" className="story-part">
        <h3>{t('My first AI services','我第一次把 AI 做成服务')}</h3>
        <p>{story.servicesIntro[lang]}</p>
        <div className="experiments">{story.experiments.map(row =>
          <article id={row.id} key={row.id}>
            <ExperimentDrawing audio={row.id === 'train-your-own-voice'}/>
            <div className="meta">{row.id === 'fooocus' ? '2024.03　/　IMAGE' : '2023.10　/　AUDIO'}</div>
            <h3>{row.title[lang]}</h3>
            <div className="seq">{row.steps.map((label,i) => <Fragment key={label.en}>
              {i>0 && <b aria-hidden="true">→</b>}<span>{label[lang]}</span>
            </Fragment>)}</div>
            <p>{row.body[lang]}</p>
            <div className="rlinks">{resources[row.id].map(repo => <a key={repo} href={'https://huggingface.co/shihuojian/'+repo}>
              {repo === 'fooocus' ? 'Fooocus' : repo === 'jupyter' ? 'JupyterLab' : repo} ↗</a>)}</div>
          </article>
        )}</div>
      </div>
      <div className="story-part" id="ai-2026">
        <h3>{t('2026 · Bringing AI into software engineering','2026 年，当 AI 开始参与软件研发')}</h3>
        <p>{story.timelineIntro[lang]}</p>
        <div className="steps">{story.timeline.map(row => {
          const project = byId.get(row.project)
          return project && <div key={row.project}><time>{row.date[lang]}</time>
            <div><a href={project.path}>{project.title} ↗</a></div><p>{row.body[lang]}</p>
          </div>
        })}</div>
      </div>
    </section>
    <section className="chapter" id="career">
      {tag('04','2015 — 2026')}
      <h2>{t('Independent work and career','独立研发与职业经历')}</h2>
      <div className="tracks">
        <div className="track-label"><b>{t('Years','时间')}</b><b>{personal}</b><b>{professional}</b></div>
        {story.tracks.map(row => <div className="track" key={row.period}>
          <b>{row.period}</b>
          {[row.personal,row.career].map((entry,i) => <div key={i}>
            <small>{i===0 ? personal : professional}</small>
            <h3>{entry.title[lang]}</h3><p>{entry.body[lang]}</p>
          </div>)}
        </div>)}
      </div>
    </section>
    <section className="chapter" id="practice">
      {tag('05',t('Engineering practice','工程实践'))}
      <div className="titlepair"><h2>{t('Engineering principles','我的工程理念')}</h2>
        <a className="ink" href={root+'blog/'}>{t('Engineering notes →','工程笔记 →')}</a>
      </div>
      <div className="casegrid" id="principles">{portfolio.principles.map(row =>
        <article key={row.id}><h3>{row.title[lang]}</h3><p>{row.description[lang]}</p></article>
      )}</div>
      <details><summary>{t('Three decisions from real projects','三个真实的工程取舍')}</summary>
        <div className="casegrid">{['payments','media-operations','document-ai'].map(id => {
          const row = portfolio.cases.find(item => item.id === id)
          return row && <article key={id} id={'case-'+id}><h3>{row.title[lang]}</h3><p>{row.problem[lang]}</p></article>
        })}</div>
      </details>
    </section>
    <section className="chapter proof" id="community">
      {tag('06',t('Open source contributions','开源贡献'))}
      <h2>{t('Open source and contributions','开源历程与社区贡献')}</h2>
      <div className="evidence">{story.records.map(record =>
        <a href={record.url} key={record.url}>
          <b>{record.title[lang]} <em>{record.note[lang]}</em></b>
          <p>{record.body[lang]}</p><span>{record.link[lang]}</span>
        </a>
      )}</div>
      <div className="cta" id="contact">{social}<a className="ink" href="#top">{t('Back to top ↑','回到顶部 ↑')}</a></div>
    </section>
  </article>
}
