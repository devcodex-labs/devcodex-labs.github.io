import { useEffect, useState } from 'react'

export function ShareLink({ label, success, failure }: { label:string; success:string; failure:string }) {
  const [message,setMessage] = useState('')
  return <div className="share-control">
    <button type="button" onClick={() => {
      void Promise.resolve().then(()=>navigator.clipboard.writeText(window.location.href)).then(()=>setMessage(success),()=>setMessage(failure))
    }}>{label}</button>
    <span role="status">{message}</span>
  </div>
}

export function ReadingProgress() {
  const [progress,setProgress] = useState(0)
  useEffect(() => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('.desktop-toc a')]
    const targets = links.map(link=>document.getElementById(decodeURIComponent(link.hash.slice(1))))
    const update = () => {
      let active=0
      targets.forEach((el,i)=>{ if(el && el.getBoundingClientRect().top<140) active=i })
      links.forEach((link,i)=>{ if(i===active) link.setAttribute('aria-current','location');else link.removeAttribute('aria-current') })
      const length = document.documentElement.scrollHeight - window.innerHeight
      setProgress(length > 0 ? Math.min(1,window.scrollY / length) : 0)
    }
    update()
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    return () => { window.removeEventListener('scroll',update); window.removeEventListener('resize',update) }
  }, [])
  return <progress className="reading-progress" aria-hidden="true" value={progress} max="1" />
}
