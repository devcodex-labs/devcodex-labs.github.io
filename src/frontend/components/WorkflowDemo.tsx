import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { CatalogItem } from '../../types/site.js'
import { demos, visibleHomeDemos, type DemoId, type Scenario } from '../features/home-demos.js'
import ProjectDiagram from './ProjectDiagram.js'

function selectByKey(event: KeyboardEvent<HTMLDivElement>) {
  const { key } = event
  const direction = key==='ArrowRight'||key==='ArrowDown'?1:key==='ArrowLeft'||key==='ArrowUp'?-1:0
  if (!direction && key!=='Home' && key!=='End') return
  const buttons = [...event.currentTarget.querySelectorAll('button')]
  const current = buttons.findIndex(button=>button===event.target)
  if (current < 0) return
  event.preventDefault()
  const index = key==='Home'?0:key==='End'?buttons.length-1:(current+direction+buttons.length)%buttons.length
  buttons[index]?.focus()
  buttons[index]?.click()
}

function ScenarioPanel({ id, name, zh }: { id: DemoId; name: string; zh: boolean }) {
  const { version, topic, scenarios } = demos[id]
  const [selected,setSelected] = useState(0)
  const [step,setStep] = useState(-1)
  const [running,setRunning] = useState(false)
  const [visible,setVisible] = useState(false)
  const [reduced,setReduced] = useState(false)
  const [activeTab,setActiveTab] = useState(true)
  const panel = useRef<HTMLElement>(null)
  const controls = useRef<HTMLDivElement>(null)
  const gate = useRef<HTMLButtonElement>(null)
  const replay = useRef<HTMLButtonElement>(null)
  const t = (en:string,cn:string) => zh ? cn : en
  const lang = zh ? 1 : 0
  const scenario: Scenario = scenarios[selected] ?? scenarios[0]
  const end = scenario.steps.length - 1
  const waiting = Boolean(scenario.confirm && step === end-1)
  const complete = step === end
  useEffect(() => {
    if (!panel.current) return
    const observer = new IntersectionObserver(([entry])=>setVisible(Boolean(entry?.isIntersecting)),{threshold:.18})
    observer.observe(panel.current)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => {
      setReduced(media.matches)
      if (media.matches) setRunning(false)
    }
    const visibility = () => setActiveTab(!document.hidden)
    motion()
    visibility()
    media.addEventListener('change',motion)
    document.addEventListener('visibilitychange',visibility)
    return () => {
      observer.disconnect()
      media.removeEventListener('change',motion)
      document.removeEventListener('visibilitychange',visibility)
    }
  },[])
  useEffect(() => {
    if (!running || !visible || !activeTab || reduced || waiting || complete) return
    const next = step + 1
    const timer = setTimeout(() => {
      setStep(next)
      if (next === end || (scenario.confirm && next === end-1)) setRunning(false)
    },650)
    return () => clearTimeout(timer)
  },[running,visible,activeTab,reduced,waiting,complete,step,end,scenario.confirm])
  useEffect(() => {
    if (!controls.current?.contains(document.activeElement)) return
    if (waiting) gate.current?.focus()
    if (complete) replay.current?.focus()
  },[waiting,complete])

  const status = waiting ? t('Waiting for local confirmation (simulated)','等待本机确认（模拟）') :
    complete ? t('Example complete','示例完成') :
    step < 0 ? t('Ready','就绪') :
    scenario.steps[step]?.[lang]
  return <section ref={panel} className="r05-lab gradient-surface" aria-label={name} data-demo={id} data-step={step}>
    <header className="r05-lab-heading">
      <div><h3>{name} <code>v{version}</code></h3><p>{topic[lang]}</p></div>
      <span className="r05-fixture-label">{t('Local interactive example','本地交互示例')}</span>
    </header>
    <div className="r05-lab-body">
      <div className="r05-lab-input">
        <div className="lab-scenarios" role="group" aria-label={t('Choose a scenario','选择情境')} onKeyDown={selectByKey}>
          {scenarios.map((choice,index)=>
            <button type="button" key={choice.label[0]} aria-pressed={selected===index} onClick={()=>{
              if (selected===index) return
              setSelected(index);setStep(-1);setRunning(false)
            }}>{choice.label[lang]}</button>)}
        </div>
        <div className="r05-code">
          <span>{t('Request or input','请求或输入')}</span>
          <pre><code>{scenario.input}</code></pre>
        </div>
        <ol className="r05-lab-flow" aria-label={t('Processing steps','处理步骤')}>
          {scenario.steps.map(([en,cn],index)=><li key={en} aria-current={step===index?'step':undefined} data-done={step>index || undefined}>
            <span className="r05-step-dot" aria-hidden="true" />{t(en,cn)}
          </li>)}
        </ol>
      </div>
      <div className="r05-lab-evidence">
        <div className="r05-lab-graph"><ProjectDiagram id={id} zh={zh} /></div>
        <div className="r05-result" data-complete={complete}>
          <span>{complete ? t('Example result','示例结果') : t('Expected result','预期结果')}</span>
          <pre><code>{scenario.result}</code></pre>
        </div>
        <p>{scenario.explanation[lang]}</p>
      </div>
    </div>
    <footer className="r05-lab-toolbar">
      <span role="status">{status}</span>
      <div className="demo-controls" ref={controls}>
        {!reduced && <button type="button" aria-disabled={waiting||complete} onClick={()=>{
          if (!waiting&&!complete) setRunning(!running)
        }}>{running?t('Pause','暂停'):step<0?t('Run demo','运行演示'):t('Resume','继续')}</button>}
        <button type="button" aria-disabled={waiting||complete} onClick={()=>{
          if (!waiting&&!complete) {setRunning(false);setStep(step+1)}
        }}>{t('Step','单步')}</button>
        {waiting && <button ref={gate} type="button" onClick={()=>{setRunning(false);setStep(end);replay.current?.focus()}}>
          {t('Confirm in example','模拟确认')}
        </button>}
        <button ref={replay} type="button" aria-disabled={step<0&&!running} onClick={()=>{
          if (step<0&&!running) return
          setStep(reduced?0:-1);setRunning(!reduced)
        }}>{t('Replay','重播')}</button>
      </div>
    </footer>
  </section>
}

export default function WorkflowDemo({ zh, projects }: { zh: boolean; projects: CatalogItem[] }) {
  const [selected,setSelected] = useState<DemoId>()
  const available = visibleHomeDemos(projects)
  const current = available.find(item=>item.id===selected) ?? available[0]
  if (!current) return null
  return <section className="section showcase">
    <p className="eyebrow">{zh?'工程演示':'Engineering demos'}</p>
    <h2>{zh?'请求、执行、验证':'Request, execute, verify'}</h2>
    <div className="showcase-selector" role="group" aria-label={zh?'选择演示':'Choose a demo'} onKeyDown={selectByKey}>
      {available.map(({id,name})=><button key={id} type="button" aria-pressed={current.id===id} onClick={()=>setSelected(id)}>{name}</button>)}
    </div>
    <ScenarioPanel key={current.id} id={current.id} name={current.name} zh={zh} />
  </section>
}
