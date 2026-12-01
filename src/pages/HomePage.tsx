import { ArrowRight, ArrowUpRight } from 'lucide-react'

interface HomePageProps {
  onNavigate: (path: string) => void
  onOpenFaq: () => void
}

export function HomePage({ onNavigate, onOpenFaq }: HomePageProps) {
  return (
    <main id="main-content" className="editorial-landing">
      <section className="landing-hero" aria-label="Introduction">
        <div className="hero-eyebrow">Cinematic Editorial × CSV Pipeline</div>

        <h1 className="landing-display">
          Curated <em className="living-gradient-text">Pipeline</em>
          <br />
          Built from <em className="living-gradient-text">Signal.</em>
        </h1>

        <div className="landing-asymmetric-row">
          <p className="landing-manifesto">
            A calm, high-contrast workspace shaped strictly by the CSV files you
            bring. Zero preloaded noise, zero backend lock-in — just clear
            momentum from raw spreadsheet to closed conversation.
          </p>

          <div className="landing-cta-group">
            <a
              href="/workspace"
              className="btn-gradient living-gradient-surface"
              style={{ textDecoration: 'none' }}
              onClick={(e) => {
                e.preventDefault()
                onNavigate('/workspace')
              }}
            >
              <span>Open Workspace</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>

            <a
              href="/#faq"
              className="btn-ghost"
              style={{ textDecoration: 'none' }}
              onClick={(e) => {
                e.preventDefault()
                onOpenFaq()
              }}
            >
              <span>How it works</span>
            </a>
          </div>
        </div>
      </section>

      <section
        className="editorial-pillars"
        aria-label="Core Workspace Principles"
      >
        <article className="pillar-row">
          <div className="pillar-index">01</div>
          <h2 className="pillar-title">
            <em className="living-gradient-text">CSV-Only</em> Ingestion
          </h2>
          <p className="pillar-copy">
            Leads enter exclusively when you drop a <code>.csv</code> file.
            Automatic delimiter detection, RFC-4180 parsing, smart header
            mapping, and full preservation of extra columns.
          </p>
        </article>

        <article className="pillar-row">
          <div className="pillar-index">02</div>
          <h2 className="pillar-title">
            <em className="living-gradient-text">Living</em> Momentum
          </h2>
          <p className="pillar-copy">
            Score intent, filter across seven focused stages, edit next actions
            inline, and persist your entire pipeline privately inside your own
            browser.
          </p>
        </article>

        <article className="pillar-row">
          <div className="pillar-index">03</div>
          <h2 className="pillar-title">
            <em className="living-gradient-text">Effortless</em> Export
          </h2>
          <p className="pillar-copy">
            Copy filtered views straight to Google Sheets in one click or
            download a standards-compliant CSV preserving every stage update and
            custom field.
          </p>
        </article>
      </section>

      <section className="landing-closing-band" aria-label="Launch Workspace">
        <div className="section-kicker">Ready when your CSV is</div>
        <h2 className="landing-closing-title">
          Leave the clutter behind.{' '}
          <em className="living-gradient-text">Enter the desk.</em>
        </h2>
        <div style={{ marginTop: '1.75rem' }}>
          <a
            href="/workspace"
            className="btn-ghost landing-launch-link"
            style={{ textDecoration: 'none' }}
            onClick={(e) => {
              e.preventDefault()
              onNavigate('/workspace')
            }}
          >
            <span>Go to /workspace</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </section>
    </main>
  )
}

export default HomePage
