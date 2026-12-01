import { useState } from 'react'
import { Check, Share2 } from 'lucide-react'

interface SiteFooterProps {
  onNavigate: (path: string) => void
  onOpenCookiePreferences: () => void
}

export function SiteFooter({
  onNavigate,
  onOpenCookiePreferences,
}: SiteFooterProps) {
  const [shared, setShared] = useState(false)

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault()
    onNavigate(path)
  }

  const handleShare = async () => {
    const shareUrl = window.location.origin
    const shareData = {
      title: 'Lead Desk — Editorial CSV Pipeline',
      text: 'A local-first, editorial CSV lead pipeline workspace.',
      url: shareUrl,
    }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl)
        setShared(true)
        window.setTimeout(() => setShared(false), 2000)
      }
    } catch {
      // User dismissed share sheet
    }
  }

  return (
    <footer className="site-footer" aria-label="Site footer">
      <div className="footer-brand">
        <span className="brand-dot living-gradient-surface" aria-hidden="true" />
        <span>Lead Desk · Local-First CSV CRM</span>
      </div>

      <nav className="footer-nav" aria-label="Footer links">
        <a href="/" onClick={(e) => handleLink(e, '/')}>
          Home
        </a>
        <a href="/workspace" onClick={(e) => handleLink(e, '/workspace')}>
          Workspace
        </a>
        <a
          href="/#faq"
          onClick={(e) => {
            e.preventDefault()
            onNavigate('/#faq')
          }}
        >
          FAQ
        </a>
        <a href="/privacy" onClick={(e) => handleLink(e, '/privacy')}>
          Privacy Policy
        </a>
        <a href="/terms" onClick={(e) => handleLink(e, '/terms')}>
          Terms of Service
        </a>
        <button
          type="button"
          className="footer-action-btn"
          onClick={onOpenCookiePreferences}
        >
          Cookie preferences
        </button>
        <button
          type="button"
          className="footer-action-btn"
          onClick={() => void handleShare()}
          aria-label="Share Lead Desk"
        >
          {shared ? <Check size={12} aria-hidden="true" /> : <Share2 size={12} aria-hidden="true" />}
          <span>{shared ? 'Link copied' : 'Share'}</span>
        </button>
      </nav>
    </footer>
  )
}
