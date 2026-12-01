import { ArrowLeft } from 'lucide-react'

interface LegalPageProps {
  onNavigate: (path: string) => void
}

export function PrivacyPage({ onNavigate }: LegalPageProps) {
  return (
    <main id="main-content" className="legal-page">
      <a
        href="/"
        className="btn-ghost"
        style={{ textDecoration: 'none', marginBottom: '2rem' }}
        onClick={(e) => {
          e.preventDefault()
          onNavigate('/')
        }}
      >
        <ArrowLeft size={14} aria-hidden="true" />
        <span>Back to Pipeline</span>
      </a>

      <div className="hero-eyebrow">Legal · Transparency</div>
      <h1 className="legal-title">
        Privacy <em className="living-gradient-text">Policy</em>
      </h1>
      <p className="legal-updated">Last updated: November 30, 2026</p>

      <div className="legal-body">
        <section>
          <h2>1. Local-First CSV &amp; Account Processing</h2>
          <p>
            Lead Desk processes every uploaded <code>.csv</code> file entirely inside
            your web browser. Lead records—including company names, contacts,
            email addresses, notes, scores, and pipeline stages—are stored locally
            per account in your browser&apos;s <code>localStorage</code> and are never
            transmitted to or stored on a Lead Desk backend server. Local
            account passwords are salted and hashed in-browser using Web Crypto
            PBKDF2 (SHA-256).
          </p>
        </section>

        <section>
          <h2>2. Analytics &amp; Cookies</h2>
          <p>
            By default, Lead Desk runs without third-party tracking. If you click{' '}
            <strong>Accept analytics</strong> in the Cookie preferences banner,
            Lead Desk enables Vercel Web Analytics to collect aggregated,
            cookieless traffic metrics (page path, device viewport, and
            performance telemetry). No CSV contents or lead PII are ever sent to
            analytics.
          </p>
        </section>

        <section>
          <h2>3. Your Data Controls</h2>
          <p>
            You retain full ownership and control of your workspace at all times:
          </p>
          <ul>
            <li>
              <strong>Export:</strong> Download your entire pipeline at any time
              using <strong>Download CSV</strong> or <strong>Copy for Sheets</strong>.
            </li>
            <li>
              <strong>Delete:</strong> Click <strong>Clear all</strong> in the
              top navigation bar to erase all locally stored leads immediately.
            </li>
            <li>
              <strong>Consent:</strong> Update or withdraw analytics consent at
              any time via <strong>Cookie preferences</strong> in the footer.
            </li>
          </ul>
        </section>

        <section>
          <h2>4. Hosting Infrastructure</h2>
          <p>
            This static web application is hosted on Vercel. Standard server
            access logs (such as IP address and request timestamp) may be
            processed transiently by Vercel&apos;s edge network for security and
            delivery reliability.
          </p>
        </section>
      </div>
    </main>
  )
}

export default PrivacyPage
