import type { ReactNode } from 'react'
import '../styles/index.css'

export default function RootLayout({ children }: { children?: ReactNode }) {
  return <div className="site-shell">{children}</div>
}
