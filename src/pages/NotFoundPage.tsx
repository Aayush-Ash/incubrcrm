import { ArrowLeft } from 'lucide-react'

interface NotFoundPageProps {
  onNavigate: (path: string) => void
}

export function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <main id="main-content" className="not-found-page">
      <div className="hero-eyebrow">Error · Unmapped Route</div>
      <h1 className="not-found-code living-gradient-text">404</h1>
      <h2 className="not-found-title">
        This page is not in your{' '}
        <em className="living-gradient-text">pipeline.</em>
      </h2>
      <p className="not-found-body">
        The address you requested doesn&apos;t match an active Lead Desk view.
        Return to the workspace to upload a CSV or review your active leads.
      </p>
      <div style={{ marginTop: '2rem', display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
        <a
          href="/"
          className="btn-gradient living-gradient-surface"
          style={{ textDecoration: 'none' }}
          onClick={(e) => {
            e.preventDefault()
            onNavigate('/')
          }}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Return Home</span>
        </a>
        <a
          href="/workspace"
          className="btn-ghost"
          style={{ textDecoration: 'none' }}
          onClick={(e) => {
            e.preventDefault()
            onNavigate('/workspace')
          }}
        >
          Open Workspace
        </a>
      </div>
    </main>
  )
}

export default NotFoundPage
