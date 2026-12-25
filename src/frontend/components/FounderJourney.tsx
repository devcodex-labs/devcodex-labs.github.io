import { Fragment, useEffect, useRef, type ReactNode } from 'react'
import type { CatalogItem, Founder, FounderStory, Portfolio } from '../../types/site.js'
import { Art } from './Studio.js'

type Props = {
  title: string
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
function sketch(name: string, className?: string) {
  return <img className={className} src={'/assets/studio/' + name + '.webp'} loading="lazy" alt="" />
}
function TopicIcon({id}: {id: string}) {
  if (id === 'permission-core') return <svg aria-hidden="true" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m7 7-6 6 6 6m12-12 6 6-6 6M16 3l-6 20"/></svg>
  if (id === 'fooocus' || id === 'train-your-own-voice') return <svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {id === 'fooocus' ? <><rect x="2" y="4" width="24" height="20" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m3 21 6-5 4 3 6-8 7 8"/></> : <path d="M2 12v4m4-7v10m4-15v20m4-14v8m4-12v16m4-12v8m4-6v4"/>}
  </svg>
  return sketch(id === 'devcodex' ? 'codex-bridge' : id === 'intent-runtime' ? 'capability-graph' : id)
}
function Topic({id, title, body, children}: {id:string; title:string; body:string; children:ReactNode}) {
  return <article className="ritem" id={id} tabIndex={-1}>
    <div className="rico"><TopicIcon id={id}/></div>
    <div><h3>{title}</h3><p>{body}</p><div className="rlinks">{children}</div></div>
  </article>
}

export default function FounderJourney({title, lang, portfolio, story, founder, projects}:Props) {
  const t = (en:string, zh:string) => lang === 'en' ? en : zh
  const root = t('/', '/zh/')
  const github = 'https://github.com/' + founder.github
  const byId = new Map(projects.map(p => [p.id, p]))
  const sections = {
    journey: t('My journey','我的技术之路'),
    opensource: t('Open source & independent work','开源与独立研发'),
    career: t('Career & entrepreneurship','职业与创业经历'),
    practice: t('Engineering in practice','工程实践'),
    principles: t('How I work','工程理念'),
    now: t('What I’m exploring','正在探索'),
    contact: t('Get in touch','联系我'),
  }
  const short = ['Journey','Open source','Career','Case studies','Principles','Now','Contact']
  const menu = useRef<HTMLDetailsElement>(null)
  const contents = Object.entries(sections).map(([id, label], i) =>
    <a href={'#'+id} key={id} onClick={() => { if (menu.current) menu.current.open = false }}>{t(short[i] ?? label,label)}</a>)
  const navLabel = t('On this page','本页目录')
  const [before, after] = story.caption[lang].split('@ndsk/ndsk')
  useEffect(() => {
    // Preserve links shared before the revised section names.
    const aliases:Record<string,string> = {experience:'career', expertise:'opensource', work:'opensource', cases:'practice'}
    const id = location.hash.slice(1)
    if (!id) return
    const target = document.getElementById(aliases[id] ?? id)
    if (target && !window.scrollY) target.scrollIntoView({behavior:'instant'})
  }, [])
  function section(id:keyof typeof sections, children:ReactNode, extra?:ReactNode) {
    return <section className={'rband ' + id} id={id} aria-labelledby={id+'-heading'} tabIndex={-1}>
      <div className="rl"><h2 id={id+'-heading'}>{sections[id]}</h2>{extra}</div>
      <div className="rr">{children}</div>
    </section>
  }
  const topics = story.topics.map(topic => {
    const id = topic.projects[0]
    if (!id) return null
    return <Topic key={id} id={id} title={topic.title[lang]} body={topic.body[lang]}>
      {topic.projects.map(key => {
        const item = byId.get(key)
        return item && <a href={item.path} key={key}>{item.title} ↗</a>
      })}
    </Topic>
  })
  return <article className="founder-journey" aria-labelledby="portfolio-name">
    <header className="scene about" id="founder" tabIndex={-1}>
      <div className="intro">
        <h1 id="portfolio-name"><span className="stroke">{title}</span></h1>
        <p>{portfolio.profile[lang]}</p><p>{portfolio.headline[lang]}</p>
        <div className="actions"><a className="ink-link" href={github}>GitHub ↗</a>
          <a className="ink-link" href={root+'projects/'}>{t('View projects','查看项目')} →</a></div>
      </div>
      <Art name="window"/>
    </header>
    <nav className="subnav" aria-label={navLabel}>{contents}</nav>
    <details className="mpath" ref={menu}><summary>{navLabel}</summary><nav aria-label={navLabel}>{contents}</nav></details>
    {section('journey',story.journey.map((line,i) => <Fragment key={i}>
      {i === 2 && <h3>{story.question[lang]}</h3>}<p>{line[lang]}</p>
    </Fragment>))}
    {section('opensource', <>
      <div className="featuretitle" id="case-nodecloud">{sketch('vextjs')}<h3>{story.feature[lang]}</h3></div>
      <p className="rlead">{story.lead[lang]}</p>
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
      {topics.slice(0,2)}
      {story.experiments.map(row => <Topic key={row.id} id={row.id} title={row.title[lang]} body={row.body[lang]}>
        {resources[row.id].map(repo => <a key={repo} href={'https://huggingface.co/shihuojian/'+repo}>
          {repo === 'fooocus' ? 'Fooocus' : repo === 'jupyter' ? 'JupyterLab' : repo} ↗</a>)}
      </Topic>)}
      {topics.slice(2)}
    </>, <><a className="see" href={root+'projects/'}>{t('All projects','全部项目')} →</a>{sketch('tools','toolsketch')}</>)}
    {section('career',portfolio.experience.map(row => <div className="careerline" key={row.id}>
      <span className="period">{row.start}{row.end ? '–'+row.end : t('–present',' 至今')}</span>
      <div><h3>{row.role[lang]}</h3><p>{row.context[lang]}</p></div>
    </div>))}
    {section('practice',<div className="casegrid">
      {['payments','media-operations','document-ai'].map(id => {
        const row = portfolio.cases.find(item => item.id === id)
        return row && <article key={id} id={'case-'+id}><h3>{row.title[lang]}</h3><p>{row.problem[lang]}</p></article>
      })}
    </div>, <a className="see" href={root+'blog/'}>{t('Engineering notes','工程笔记')} →</a>)}
    {section('principles',portfolio.principles.map(row =>
      <p key={row.id} className="ruleline"><b>{row.title[lang]}</b> {row.description[lang]}</p>))}
    {section('now',<div className="explore"><div>{story.now.map(line => <p key={line.en}>{line[lang]}</p>)}</div>{sketch('drawing')}</div>)}
    {section('contact',<div className="rcontact"><p>{story.contact[lang]}</p>
      <div className="rlinks"><a href={github}>GitHub ↗</a><a href="https://x.com/rockyshi_93">X ↗</a></div></div>)}
  </article>
}
