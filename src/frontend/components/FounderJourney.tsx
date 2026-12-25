import { useEffect } from 'react'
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
  experience: 'career', expertise: 'work', cases: 'practice', journey: 'story', opensource: 'work',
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

function sketch(name: string, eager = false) {
  const aspectRatio = name === 'window' ? '830/524' : name === 'tools' ? '735/368' : name === 'drawing' ? '829/500' : undefined
  return <img src={'/assets/studio/'+name+'.webp'} alt="" style={{aspectRatio}} loading={eager ? 'eager' : 'lazy'}/>
}

export default function FounderJourney({lang, portfolio, story, founder, projects}: Props) {
  const t = (en: string, zh: string) => lang === 'en' ? en : zh
  const root = t('/', '/zh/')
  const byId = new Map(projects.map(p => [p.id, p]))
  const [before, after] = story.caption[lang].split('@ndsk/ndsk')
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
        <p>{portfolio.headline[lang].split(/(AI 开发工具 Codex Bridge。)/).map((part,i) =>
          i % 2 ? <span className="tool-name" key={i}>{part}</span> : part)}</p>
        <div className="cta"><a className="ink" href="#story">{t('The VextJS story ↓','VextJS 的故事 ↓')}</a>{social}</div>
      </div>
      <div className="windowart">{sketch('window',true)}</div>
    </header>
    <nav className="years" aria-label={t('Milestones','关键年份')}>
      {story.milestones.map(row => <a key={row.year} href={'#'+row.target}><b>{row.year}</b><span>{row.label[lang]}</span></a>)}
    </nav>
    <section className="chapter" id="story">
      {tag('01',t('Behind the framework','框架背后的故事'))}
      <div className="lead">
        <div id="case-nodecloud"><h2>{story.question[lang]}</h2><p>{story.lead[lang]}</p><p>{story.feature[lang]}</p></div>
        <figure id="framework">
          <figcaption className="figtitle">FIG. 01 <span>FRAMEWORK EVOLUTION</span></figcaption>
          <FrameworkDrawing/>
          <div className="legend">
            <a href="https://huggingface.co/shihuojian/nodecloud">NodeCloud<small>{t('Low-code platform','低代码平台')}</small></a>
            <a href="https://github.com/devcodex-labs/ndsk">ndsk<small>{t('First framework','框架初版')}</small></a>
            <a href={root+'projects/vextjs/'}>VextJS<small>{t('Full-stack framework','全栈框架')}</small></a>
          </div>
        </figure>
      </div>
      <details className="history">
        <summary>{t('Read the development history','展开完整研发历程')} <span>2015 — 2026</span></summary>
        <div className="more">
          {story.journey.map(row => <p key={row.en}>{row[lang]}</p>)}
          <ol className="chron">{story.history.map(row => <li key={row.period.en}>
            <span className="period">{row.period[lang]}</span><p>{row.body[lang]}</p>
          </li>)}</ol>
          <p className="caption">{before}<a href="https://www.npmjs.com/package/@ndsk/ndsk">@ndsk/ndsk</a>{after}</p>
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
    </section>
    <section className="chapter" id="work">
      {tag('02',t('Open source','开源与独立研发'))}
      <div className="titlepair"><h2>{t('Selected projects','代表作品')}</h2>
        <a className="ink" href={root+'projects/'}>{t('All projects →','全部项目 →')}</a>
      </div>
      <div className="works">{story.selected.map(row => {
        const project = byId.get(row.project)
        return project && <a className="work" key={row.project} href={project.path}>
          {sketch(row.project)}<h3>{project.title}</h3><p>{row.summary[lang]}</p><span>↗</span>
        </a>
      })}</div>
      <div className="notes">{story.topics.map(topic =>
        <details key={topic.title.en} id={topic.projects[0]}>
          <summary>{topic.title[lang]}</summary>
          <div className="more"><p>{topic.body[lang]}</p><div className="rlinks">
            {topic.projects.map(key => {
              const project = byId.get(key)
              return project && <a href={project.path} key={key}>{project.title} ↗</a>
            })}
          </div></div>
        </details>
      )}</div>
    </section>
    <section className="chapter" id="experiments">
      {tag('03',t('Generative AI experiments','生成式 AI 探索'))}
      <h2>{t('Voice and image experiments','从声音到图像')}</h2>
      <div className="experiments">{story.experiments.map(row =>
        <article id={row.id} key={row.id}>
          <ExperimentDrawing audio={row.id === 'train-your-own-voice'}/>
          <div className="meta">{row.id === 'fooocus' ? '2024.03　/　IMAGE' : '2023.10　/　AUDIO'}</div>
          <h3>{row.title[lang]}</h3><p>{row.body[lang]}</p>
          <div className="rlinks">{resources[row.id].map(repo => <a key={repo} href={'https://huggingface.co/shihuojian/'+repo}>
            {repo === 'fooocus' ? 'Fooocus' : repo === 'jupyter' ? 'JupyterLab' : repo} ↗</a>)}</div>
        </article>
      )}</div>
    </section>
    <section className="chapter split" id="career">
      <div>{tag('04',t('Career','职业与创业经历'))}<h2>{t('My background','一路走来')}</h2>{sketch('tools')}</div>
      <div>{portfolio.experience.map(row => <div className="careerline" key={row.id}>
        <span className="period">{row.start}{row.end ? '–'+row.end : t('–present',' 至今')}</span>
        <div><h3>{row.role[lang]}</h3><p>{row.context[lang]}</p></div>
      </div>)}</div>
    </section>
    <section className="chapter" id="practice">
      {tag('05',t('Engineering practice','工程实践'))}
      <div className="titlepair"><h2>{t('How I approach problems','工程中的取舍')}</h2>
        <a className="ink" href={root+'blog/'}>{t('Articles →','工程笔记 →')}</a>
      </div>
      <div className="casegrid">{['payments','media-operations','document-ai'].map(id => {
        const row = portfolio.cases.find(item => item.id === id)
        return row && <article key={id} id={'case-'+id}><h3>{row.title[lang]}</h3><p>{row.problem[lang]}</p></article>
      })}</div>
      <details id="principles"><summary>{t('Three principles I work by','我坚持的三条工程原则')}</summary>
        <div className="more">{portfolio.principles.map(row =>
          <p key={row.id} className="ruleline"><b>{row.title[lang]}</b> {row.description[lang]}</p>)}</div>
      </details>
    </section>
    <section className="ending" id="now">
      <div>{tag('06',t('What’s next','正在探索'))}
        <h2>{story.now[0]?.[lang]}</h2>
        {story.now.slice(1).map(row => <p key={row.en}>{row[lang]}</p>)}
        <div className="cta" id="contact">{social}<a className="ink" href="#top">{t('Back to top ↑','回到顶部 ↑')}</a></div>
      </div>
      {sketch('drawing')}
    </section>
  </article>
}
