import { useEffect, useState } from 'react'

export default function ThemeControl({ label }: { label: string }) {
  const [light, setLight] = useState(false)
  useEffect(() => {
    try { setLight(localStorage.getItem('devcodex-theme') === 'light') } catch { /* preference unavailable */ }
  }, [])
  return <button type="button" className="theme-control" aria-label={label} aria-pressed={light} onClick={() => {
    const next = !light
    setLight(next)
    document.documentElement.dataset.theme = next ? 'light' : 'dark'
    try { localStorage.setItem('devcodex-theme', next ? 'light' : 'dark') } catch { /* preference unavailable */ }
  }}><span aria-hidden="true">{light ? '☾' : '☼'}</span></button>
}
