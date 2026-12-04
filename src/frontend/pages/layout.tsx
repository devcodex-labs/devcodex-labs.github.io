import type { ReactNode } from 'react'
import '../styles/index.css'
import '../styles/site.css'

export default function RootLayout({ children }: { children?: ReactNode }) {
  return <div className="site-shell">{children}</div>
}
