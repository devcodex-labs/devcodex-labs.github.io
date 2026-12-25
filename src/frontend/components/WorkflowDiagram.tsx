type Props = { zh: boolean; scenario: 'release' | 'editorial' }

function Step({x,y,label}:{x:number; y:number; label:string}) {
  return <>
    <rect x={x-64} y={y-23} width="128" height="46" rx="5" fill="var(--sheet)" stroke="currentColor" strokeWidth="1.6"/>
    <text x={x} y={y+5} textAnchor="middle" fontSize="16" fontWeight="600" fill="currentColor">{label}</text>
  </>
}

export function WorkflowDiagram({zh,scenario}:Props) {
  const [input,first,second,approval,title,caption] = scenario==='release'
    ? zh ? ['提交改动','代码复审','自动化测试','人工确认','流程示意 · 软件发布','复审和测试都通过后，才进入发布确认。'] as const
      : ['Submit work','Code review','Run tests','Approval','RELEASE REVIEW','Both checks must pass before release approval.'] as const
    : zh ? ['提交文稿','核对来源','编辑校对','确认发布','流程示意 · 内容发布','两项检查均通过，交给作者确认发布。'] as const
      : ['Send draft','Check facts','Copyedit','Sign-off','EDITORIAL REVIEW','The author decides whether to publish after both checks.'] as const
  return <figure className="diagram">
    <figcaption><b>FIG. 01</b>　{title}</figcaption>
    <svg viewBox="0 0 490 217" role="img" aria-label={input+' → '+first+' + '+second+' → '+approval}>
      <path d="M139 110H159Q169 110 169 100V60Q169 49 180 49H191M169 108V160Q169 171 180 171H191M319 49H332Q342 49 342 60V99Q342 110 353 110H365M319 171H332Q342 171 342 160V106" fill="none" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M183 44L190 49L183 54M183 166L190 171L183 176M355 105L362 110L355 115" fill="none" stroke="currentColor" strokeWidth="1.6"/>
      <Step x={75} y={110} label={input}/><Step x={255} y={49} label={first}/><Step x={255} y={171} label={second}/>
      <rect x="364" y="87" width="116" height="46" rx="5" fill="var(--sheet)" stroke="var(--red)" strokeWidth="1.6"/>
      <text x="422" y="115" textAnchor="middle" fontSize="16" fontWeight="600" fill="var(--accent2)">{approval}</text>
      <g fill="var(--red)"><circle cx="169" cy="110" r="4"/><circle cx="342" cy="110" r="4"/></g>
    </svg>
    <p>{caption}</p>
  </figure>
}
