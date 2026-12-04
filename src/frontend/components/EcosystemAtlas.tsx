import { useState } from 'react'
import type { CatalogItem, Relation, Taxon } from '../../types/site.js'
import { factLabel } from '../features/labels.js'

export function ProjectRelations({ projects, relations, zh }: { projects: CatalogItem[]; relations: Relation[]; zh: boolean }) {
  const byId = new Map(projects.map(project=>[project.id,project]))
  const visible = relations.filter(row=>byId.has(row.from) && byId.has(row.to))
  if (!visible.length) return null
  return <section className="relation-panel">
    <h2>{zh ? '项目关系' : 'Project relationships'}</h2>
    <ul>{visible.map(row=>{
      const from = byId.get(row.from)!, to = byId.get(row.to)!
      return <li key={row.from+'/'+row.to+'/'+row.kind} data-relation={row.kind}>
        <div className="relation-edge"><a href={from.path}>{from.title}</a><span aria-hidden="true">→</span><a href={to.path}>{to.title}</a></div>
        <small>{factLabel(row.kind,zh)}</small>
        <p>{row.summary[zh?'zh-CN':'en']}</p>
      </li>
    })}</ul>
  </section>
}

export default function EcosystemAtlas({ categories, projects, relations, zh }: {
  categories: Taxon[]; projects: CatalogItem[]; relations: Relation[]; zh: boolean
}) {
  const [selected, setSelected] = useState(0)
  const lang = zh?'zh-CN':'en'
  if (!categories.length) return null
  const title = zh?'工程图谱':'Engineering atlas'
  const entries = (id: string) => projects.filter(project=>project.category===id)
  const selectedIds = new Set(entries(categories[selected]!.id).map(item=>item.id))
  return <>
    <section className="atlas" aria-label={title}>
      <h2>{title}</h2>
      <div className="atlas-network">
        <div className="atlas-hub">DevCodex Labs</div>
        <ul aria-label={zh?'按技术方向查看项目':'Explore projects by technology track'}>
          {categories.map((category,index)=><li key={category.id}><button type="button" aria-pressed={index===selected}
            onClick={()=>{setSelected(index);document.getElementById('track-'+category.id)?.focus()}}>
            <strong>{category.title[lang]}</strong>
            <small>{entries(category.id).length} {zh?'个项目':entries(category.id).length===1?'project':'projects'}</small>
          </button></li>)}
        </ul>
      </div>
      <div className="atlas-grid">
        <div className="atlas-tabs" role="tablist" aria-label={zh?'技术方向':'Technology tracks'} aria-orientation="vertical">
          {categories.map((category,index)=><button type="button" role="tab" key={category.id}
            id={'track-'+category.id} aria-controls={'atlas-'+category.id}
            aria-selected={selected===index} tabIndex={selected===index?0:-1}
            onClick={()=>setSelected(index)} onKeyDown={event=>{
              const count = categories.length
              const next = event.key==='Home'?0 : event.key==='End'?count-1 :
                event.key==='ArrowDown' || event.key==='ArrowRight' ? (index+1)%count :
                event.key==='ArrowUp' || event.key==='ArrowLeft' ? (index+count-1)%count : undefined
              if (next===undefined) return
              event.preventDefault()
              setSelected(next)
              document.getElementById('track-'+categories[next]!.id)?.focus()
            }}>{category.title[lang]}</button>)}
        </div>
        {categories.map((category,index)=><div key={category.id} id={'atlas-'+category.id}
          role="tabpanel" aria-labelledby={'track-'+category.id} hidden={index!==selected} className="atlas-panel">
          <h3>{category.title[lang]}</h3>
          <ul className="atlas-nodes">{entries(category.id).map(item=><li key={item.path}>
            <a href={item.path}>{item.title} <span aria-hidden="true">↗</span></a>
          </li>)}</ul>
        </div>)}
      </div>
    </section>
    <ProjectRelations projects={projects} relations={relations.filter(row=>selectedIds.has(row.from)||selectedIds.has(row.to))} zh={zh} />
    <noscript><ul>{projects.map(item=><li key={item.path}><a href={item.path}>{item.title}</a></li>)}</ul></noscript>
  </>
}
