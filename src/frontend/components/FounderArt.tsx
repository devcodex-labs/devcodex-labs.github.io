import type { ReactNode } from 'react'

function Layer({ y, warm, children }: { y: number; warm?: boolean; children?: ReactNode }) {
  return <g transform={'translate(0 '+y+')'}>
    <path d="M-52 0v8L0 34l52-26V0" fill="var(--shade)"/>
    <path d="M0 26v8M-52 0l52-26L52 0 0 26Z" fill={warm ? 'var(--warm)' : 'var(--sheet)'}/>
    <g transform="matrix(1 .5 -1 .5 0 -26)">{children}</g>
  </g>
}

export function FrameworkDrawing() {
  const guides = <path d="M-52 -35V20M52 -35V20M0 0V48" strokeDasharray="3 4" opacity=".44"/>
  return <svg viewBox="0 0 530 155" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
    <path d="M147 85h56m-8-6 8 6-8 6M326 85h54m-8-6 8 6-8 6" stroke="var(--red)"/>
    <g transform="translate(86 82)">
      <Layer y={-3}>
        <path d="M0 11H52M8 20H26M8 28H44M8 36H40M8 43H21"/>
        <path d="M5 5h2m4 0h2m4 0h2" stroke="var(--red)" strokeWidth="3"/>
      </Layer>
    </g>
    <g transform="translate(265 82)">
      {guides}<Layer y={15} warm/>
      <Layer y={-19}>
        <path d="M13 26H26V12H40M26 26V40H40"/>
        <circle cx="12" cy="26" r="4.5" fill="var(--red)"/>
        <circle cx="40" cy="12" r="4.5" fill="var(--red)"/>
        <circle cx="40" cy="40" r="4.5" fill="var(--red)"/>
      </Layer>
    </g>
    <g transform="translate(444 82)">
      {guides}<Layer y={26}/><Layer y={-4} warm/>
      <Layer y={-34}><path fill="var(--red)" stroke="none" d="M8 11L25 43L30 33L20 11ZM25 26L30 11H44L32 33Z"/></Layer>
    </g>
  </svg>
}

const peaks = [[18,22,9],[46,39,7],[12,56,4],[30,76,11],[40,106,5],[17,114,9]] as const
function bar(i: number) {
  const sum = peaks.reduce((total,[size,center,width]) => total + size * Math.exp(-(((i-center)/width)**2)), 0)
  const height = 1 + sum * (.3 + .7 * Math.abs(Math.sin(i * 4.2)))
  return 'M'+(i*4+3)+' '+(54-height).toFixed(1)+'v'+(height*2).toFixed(1)
}

export function ExperimentDrawing({ audio }: { audio: boolean }) {
  return <svg className="print" aria-hidden="true" viewBox="0 0 570 108" stroke="currentColor" strokeWidth="1.9" fill="none">
    {audio ? <>
      <path d={Array.from({length:142}, (_,i) => i<29 || i>47 ? bar(i) : '').join('')}/>
      <path stroke="var(--red)" d={Array.from({length:19}, (_,i) => bar(i+29)).join('')}/>
    </> : <>
      <circle cx="389" cy="36" r="21" fill="var(--red)" stroke="none"/>
      {Array.from({length:23}, (_,i) => {
        const y = 88+i*1.28
        return <path key={i} fill="var(--sheet)" strokeWidth="1"
          d={['M0',y,'C91',y-8,170+i*5,i*2-69,285+i*4,i*3+42,'S469',2*i+6,580,y-33,'V135H0Z'].join(' ')}/>
      })}
    </>}
  </svg>
}
