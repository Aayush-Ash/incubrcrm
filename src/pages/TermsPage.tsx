import { ArrowLeft } from 'lucide-react'

interface LegalPageProps {
  onNavigate: (path: string) => void
}

export function TermsPage({ onNavigate }: LegalPageProps) {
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

      <div className="hero-eyebrow">Legal · Agreement</div>
      <h1 className="legal-title">
        Terms of <em className="living-gradient-text">Service</em>
      </h1>
      <p className="legal-updated">Last updated: November 30, 2026</p>

      <div className="legal-body">
        <section>
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing or using Lead Desk, you agree to be bound by these Terms
            of Service. If you do not agree with these terms, please discontinue
            use of the application.
          </p>
        </section>

        <section>
          <h2>2. Local Workspace &amp; Data Responsibility</h2>
          <p>
            Lead Desk is a browser-based CSV pipeline interface. You are solely
            responsible for the accuracy, legality, and compliance of any CSV
            datasets you import—including compliance with applicable privacy,
            data-protection, and outreach regulations (such as GDPR, CCPA, and
            CAN-SPAM).
          </p>
        </section>

        <section>
          <h2>3. Persistence &amp; Backups</h2>
          <p>
            Because Lead Desk stores workspace state in your browser&apos;s{' '}
            <code>localStorage</code> without a remote cloud database, clearing
            your browser site data or switching devices removes local state. We
            recommend regularly exporting your updated pipeline via{' '}
            <strong>Download CSV</strong>.
          </p>
        </section>

        <section>
          <h2>4. Disclaimer &amp; Limitation of Liability</h2>
          <p>
            Lead Desk is provided &ldquo;as is&rdquo; and &ldquo;as
            available&rdquo; without warranties of any kind, express or implied.
            To the fullest extent permitted by law, Lead Desk and its creators
            shall not be liable for any indirect, incidental, or consequential
            damages, including loss of local browser data or business revenue.
          </p>
        </section>
      </div>
    </main>
  )
}

export default TermsPage
