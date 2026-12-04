import { useEffect, useRef, useState } from 'react'
import RequestDemo from './RequestDemo.js'

export default function WorkflowDemo({ zh }: { zh: boolean }) {
  const [demo,setDemo] = useState('vext')
  const [step,setStep] = useState(-1)
  const [running,setRunning] = useState(false)
  const [visible,setVisible] = useState(false)
  const [reduced,setReduced] = useState(false)
  const [activeTab,setActiveTab] = useState(true)
  const container = useRef<HTMLElement>(null)
  const controls = useRef<HTMLDivElement>(null)
  const gate = useRef<HTMLButtonElement>(null)
  const replay = useRef<HTMLButtonElement>(null)
  const t = (en:string, cn:string) => zh ? cn : en
  const stages = demo === 'bridge' ? [
    t('Host request','宿主请求'),t('Review scope','核对范围'),t('Confirm local action','确认本机操作'),t('Return evidence','回传证据'),
  ] : [
    t('Load workflow','读取工作流'),t('Validate inputs','校验输入'),t('Confirm next stage','确认进入下一阶段'),t('Record result','记录结果'),
  ]
  useEffect(() => {
    if (!container.current) return
    const observer = new IntersectionObserver(([entry])=>setVisible(Boolean(entry?.isIntersecting)),{threshold:.3})
    observer.observe(container.current)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const update = ()=>setReduced(motion.matches)
    const visibility = () => setActiveTab(!document.hidden)
    update()
    visibility()
    document.addEventListener('visibilitychange',visibility)
    motion.addEventListener('change',update)
    return ()=>{observer.disconnect();motion.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility)}
  },[])
  useEffect(() => {
    if (!running || !visible || !activeTab || step >= 2 || reduced) return
    const timeout = setTimeout(()=>setStep(step+1),650)
    return ()=>clearTimeout(timeout)
  },[running,visible,activeTab,step,reduced])
  useEffect(() => {
    if (!controls.current?.contains(document.activeElement)) return
    if (step === 2) gate.current?.focus()
    if (step === 3) replay.current?.focus()
  },[step])
  return <section className="section showcase" ref={container}>
    <p className="eyebrow">{t('Engineering demos','工程演示')}</p>
    <h2>{t('Request, execute, verify','请求、执行、验证')}</h2>
    <div className="showcase-grid">
      <div className="showcase-selector" role="group" aria-label={t('Choose a demo','选择演示')} onKeyDown={event=>{
        const direction = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 0
        if (!direction && event.key!=='Home' && event.key!=='End') return
        const buttons = [...event.currentTarget.querySelectorAll('button')]
        const current = buttons.findIndex(button=>button===event.target)
        if (current<0) return
        event.preventDefault()
        const next = buttons[event.key==='Home' ? 0 : event.key==='End' ? buttons.length-1 : (current+direction+buttons.length)%buttons.length]
        next?.focus()
        next?.click()
      }}>
        {([['vext','VextJS'],['bridge','Codex Bridge'],['flowkit','FlowKit']] as const).map(([key,label])=>
          <button key={key} aria-pressed={demo===key} onClick={()=>{setDemo(key);setStep(-1);setRunning(false)}}>{label}</button>)}
      </div>
      {demo==='vext' ? <RequestDemo zh={zh} /> : <section className="demo gradient-surface" aria-label={t('Conceptual workflow','概念工作流')}>
        <div className="demo-heading"><strong>{demo==='bridge'?'Codex Bridge':'FlowKit'}</strong><span>{t('Conceptual demo','概念演示')}</span></div>
        <ol className="request-flow">{stages.map((name,index)=><li key={name} aria-current={step===index?'step':undefined}>{name}</li>)}</ol>
        <div className="demo-toolbar">
          <div className="demo-controls" ref={controls}>
            {!reduced && <button type="button" aria-disabled={step>=2} onClick={()=>{if (step<2) setRunning(!running)}}>{running?t('Pause','暂停'):step<0?t('Run demo','运行演示'):t('Resume','继续')}</button>}
            <button type="button" aria-disabled={step >= 2} onClick={()=>{if (step < 2) {setRunning(false);setStep(step+1)}}}>{t('Step','单步')}</button>
            {step>=2 && <button type="button" ref={gate} aria-disabled={step!==2} onClick={()=>{if (step===2) {setRunning(false);setStep(3)}}}>{t('Confirm','确认')}</button>}
            <button type="button" ref={replay} aria-disabled={step<0} onClick={()=>{if (step>=0) {setStep(reduced?0:-1);setRunning(!reduced)}}}>{t('Replay','重播')}</button>
          </div>
          <span role="status">{step===2?t('Waiting for confirmation','等待确认'):step===3?t('Simulation complete','演示完成'):t('Simulation only','仅为演示')}</span></div>
      </section>}
    </div>
  </section>
}
