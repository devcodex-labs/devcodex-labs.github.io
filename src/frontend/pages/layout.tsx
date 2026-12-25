import type { ReactNode } from 'react'
import '../styles/index.css'
import '../styles/site.css'
import '../styles/home-showcase.css'
import '../styles/about-portfolio.css'
import '../styles/studio.css'
import '../styles/journal.css'
import '../styles/founder-journey.css'
import '../styles/project-features.css'

export default function RootLayout({ children }: { children?: ReactNode }) {
  return <div className="site-shell">{children}</div>
}
