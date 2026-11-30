export type CookieConsentStatus = 'accepted' | 'essential' | null

export const CONSENT_STORAGE_KEY = 'lead-desk-cookie-consent-v1'

export function loadCookieConsent(): CookieConsentStatus {
  try {
    const val = localStorage.getItem(CONSENT_STORAGE_KEY)
    if (val === 'accepted' || val === 'essential') return val
    return null
  } catch {
    return null
  }
}

export function saveCookieConsent(status: 'accepted' | 'essential') {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, status)
  } catch {
    // Ignore storage errors
  }
}

interface CookieConsentProps {
  visible: boolean
  onAccept: () => void
  onReject: () => void
  onNavigatePrivacy: () => void
}

export function CookieConsent({
  visible,
  onAccept,
  onReject,
  onNavigatePrivacy,
}: CookieConsentProps) {
  if (!visible) return null

  return (
    <aside
      className="cookie-banner"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie and analytics preferences"
    >
      <div className="cookie-banner-copy">
        <div className="cookie-banner-title">Privacy &amp; Analytics</div>
        <p className="cookie-banner-text">
          Your CSV lead data stays strictly in your browser. With your
          permission, we enable lightweight, privacy-friendly Vercel Analytics
          to measure page performance.{' '}
          <a
            href="/privacy"
            className="inline-editorial-link"
            onClick={(e) => {
              e.preventDefault()
              onNavigatePrivacy()
            }}
          >
            Read Privacy Policy
          </a>
        </p>
      </div>

      <div className="cookie-banner-actions">
        <button
          type="button"
          className="btn-ghost"
          onClick={onReject}
        >
          Essential only
        </button>
        <button
          type="button"
          className="btn-gradient living-gradient-surface"
          onClick={onAccept}
        >
          Accept analytics
        </button>
      </div>
    </aside>
  )
}
