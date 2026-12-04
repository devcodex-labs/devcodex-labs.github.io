import { useEffect, useRef, useState } from 'react'

export default function RequestDemo({ zh }: { zh: boolean }) {
  const [mode, setMode] = useState<'ssr' | 'json'>('ssr')
  const [running, setRunning] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [activeTab, setActiveTab] = useState(true)
  const [step, setStep] = useState(-1)
  const box = useRef<HTMLElement>(null)
  const controls = useRef<HTMLDivElement>(null)
  const replay = useRef<HTMLButtonElement>(null)
  const t = (en: string, cn: string) => zh ? cn : en
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => setReduced(media.matches)
    const visibility = () => setActiveTab(!document.hidden)
    motion()
    visibility()
    document.addEventListener('visibilitychange',visibility)
    media.addEventListener('change', motion)
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: 0.25 })
    if (box.current) observer.observe(box.current)
    return () => { observer.disconnect(); media.removeEventListener('change', motion); document.removeEventListener('visibilitychange',visibility) }
  }, [])
  useEffect(() => {
    if (!running || !visible || !activeTab || reduced || step >= 3) return
    const timeout = window.setTimeout(() => setStep(step + 1), 700)
    return () => window.clearTimeout(timeout)
  }, [running, visible, activeTab, reduced, step])
  useEffect(() => {
    if (step === 3 && controls.current?.contains(document.activeElement)) replay.current?.focus()
  }, [step])
  const source = mode === 'ssr' ? [
    'app.get("/", {}, async (_req, res) => {',
    '  const greeting = await app.services.example.greeting("Vext");',
    '  res.render("index", { greeting });',
    '});',
  ] : [
    'app.get("/api/hello", {}, async (_req, res) => {',
    '  const greeting = await app.services.example.greeting("Vext");',
    '  res.json({ greeting });',
    '});',
  ]
  return <section ref={box} className="gradient-surface demo" aria-label={t('Illustrative VextJS request','VextJS 请求演示')}>
    <div className="demo-heading"><strong>VextJS</strong><span>{t('One route model · Two responses','统一路由 · 两种响应')}</span></div>
    <div className="demo-code"><div className="demo-title"><i aria-hidden="true">● ● ●</i><span>src/routes/index.ts</span><b>TS</b></div>
      <pre><code>{source.map((line,index)=><span key={line}><i aria-hidden="true">{index+1}</i>{line}{'\n'}</span>)}</code></pre>
    </div>
    <ol className="request-flow" aria-label={t('Request lifecycle','请求生命周期')}>
      {['HTTP','Vext · Route','Service',mode === 'ssr' ? 'HTML' : 'JSON'].map((name,index) =>
        <li key={name} aria-current={step === index ? 'step' : undefined}>{name}</li>)}
    </ol>
    <div className="demo-output"><small>{mode === 'ssr' ? 'GET /' : 'GET /api/hello'}</small><code>{mode === 'ssr' ? 'Hello, Vext.' : '{ "greeting": "Hello, Vext." }'}</code></div>
    <div className="demo-toolbar">
      <div className="mode-switch" role="group" aria-label={t('Response format','响应格式')} onKeyDown={event=>{
        const value = event.key==='Home' ? 'ssr' : event.key==='End' ? 'json' :
          ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key) ? mode==='ssr'?'json':'ssr' : undefined
        if (!value) return
        event.preventDefault()
        const button = event.currentTarget.querySelector<HTMLButtonElement>('button[value="'+value+'"]')
        button?.focus()
        button?.click()
      }}>
        {(['ssr','json'] as const).map(value => <button key={value} type="button" value={value} aria-pressed={mode === value}
          onClick={() => { setMode(value); setStep(-1); setRunning(false) }}>{value.toUpperCase()}</button>)}
      </div>
      <div className="demo-controls" ref={controls}>
        {!reduced && <button type="button" aria-disabled={step >= 3} onClick={() => { if (step < 3) setRunning(!running) }}>
          {step >= 3 || (!running && step < 0) ? t('Run request','运行请求') : running ? t('Pause','暂停') : t('Resume','继续')}
        </button>}
        <button type="button" aria-disabled={step >= 3} onClick={() => { if (step < 3) { setRunning(false); setStep(step + 1) } }}>{t('Step','单步')}</button>
        <button type="button" ref={replay} aria-disabled={step < 0} onClick={() => { if (step >= 0) { setStep(reduced ? 0 : -1); setRunning(!reduced) } }}>{t('Replay','重播')}</button>
      </div>
    </div>
    <small className="demo-status">{t('Illustrative response','演示响应')} · {step >= 3 ? t('Complete','完成') : step < 0 ? t('Ready','就绪') : t('Step','步骤') + ' ' + (step+1)}</small>
  </section>
}
