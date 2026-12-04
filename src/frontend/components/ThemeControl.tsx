import { useEffect, useState } from 'react'

export default function ThemeControl({ label }: { label: string }) {
  const [light, setLight] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
  }, [light])

  return (
    <button type="button" aria-pressed={light} onClick={() => setLight(value => !value)}>
      {label}
    </button>
  )
}
