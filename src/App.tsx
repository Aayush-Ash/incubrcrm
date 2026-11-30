import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Analytics } from '@vercel/analytics/react'
import { track } from '@vercel/analytics'
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react'
import {
  CookieConsent,
  loadCookieConsent,
  saveCookieConsent,
  type CookieConsentStatus,
} from './components/CookieConsent'
import { CsvIngestionPanel } from './components/CsvIngestionPanel'
import { EditorialCursor } from './components/EditorialCursor'
import { FaqSection } from './components/FaqSection'
import { LeadRow } from './components/LeadRow'
import { SiteFooter } from './components/SiteFooter'
import { ThemeToggle, type ThemeMode } from './components/ThemeToggle'
import {
  HOT_SCORE_THRESHOLD,
  IN_TALKS_STAGES,
  STAGES,
  type Lead,
  type LeadStage,
  type SortOption,
} from './types/lead'
import { serializeLeadsToCsv, serializeLeadsToTsv } from './utils/csv'
import { ROUTE_SEO, applyRouteSeo } from './utils/seo'

const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

const STORAGE_LEADS_KEY = 'lead-desk-csv-leads-v1'
const STORAGE_SOURCE_KEY = 'lead-desk-csv-source-v1'
const STORAGE_THEME_KEY = 'lead-desk-theme-v1'

function loadStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(STORAGE_THEME_KEY)
    return val === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

type AppRoute = 'home' | 'privacy' | 'terms' | 'notFound'

function resolveRoute(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  if (normalized === '/') return 'home'
  if (normalized === '/privacy') return 'privacy'
  if (normalized === '/terms') return 'terms'
  return 'notFound'
}

function loadStoredLeads(): Lead[] {
  try {
    const raw = localStorage.getItem(STORAGE_LEADS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Lead[]) : []
  } catch {
    return []
  }
}

function loadStoredSource(): string {
  try {
    return localStorage.getItem(STORAGE_SOURCE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  )
  const [leads, setLeads] = useState<Lead[]>(loadStoredLeads)
  const [sourceLabel, setSourceLabel] = useState<string>(loadStoredSource)
  const [activeStage, setActiveStage] = useState<'All' | LeadStage>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('score-desc')
  const [copiedSheets, setCopiedSheets] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const [consent, setConsent] = useState<CookieConsentStatus>(loadCookieConsent)
  const [showConsentDialog, setShowConsentDialog] = useState<boolean>(
    () => loadCookieConsent() === null
  )
  const [theme, setTheme] = useState<ThemeMode>(loadStoredTheme)
  const [pullCurtainKey, setPullCurtainKey] = useState<number>(0)

  const currentRoute = resolveRoute(pathname)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    const themeMeta = document.querySelector('meta[name="theme-color"]')
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        theme === 'light' ? '#f5f1e8' : '#080808'
      )
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  useEffect(() => {
    applyRouteSeo(ROUTE_SEO[currentRoute])
  }, [currentRoute])

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LEADS_KEY, JSON.stringify(leads))
      localStorage.setItem(STORAGE_SOURCE_KEY, sourceLabel)
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [leads, sourceLabel])

  useEffect(() => {
    const onScroll = () => {
      setScrollY(window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navigate = useCallback((target: string) => {
    const [rawPath, hash] = target.split('#')
    const nextPath = rawPath || '/'
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', target)
      setPathname(nextPath)
    }
    if (hash) {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(hash)
        el?.scrollIntoView({ behavior: 'smooth' })
      })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [])

  const kpis = useMemo(() => {
    let hot = 0
    let inTalks = 0
    let won = 0

    for (const lead of leads) {
      if (lead.score !== null && lead.score >= HOT_SCORE_THRESHOLD) hot++
      if (IN_TALKS_STAGES.includes(lead.stage)) inTalks++
      if (lead.stage === 'Won') won++
    }

    return {
      total: leads.length,
      hot,
      inTalks,
      won,
    }
  }, [leads])

  const stageCounts = useMemo(() => {
    const counts: Record<'All' | LeadStage, number> = {
      All: leads.length,
      New: 0,
      Contacted: 0,
      Replied: 0,
      Meeting: 0,
      Proposal: 0,
      Won: 0,
      Lost: 0,
    }
    for (const lead of leads) {
      counts[lead.stage]++
    }
    return counts
  }, [leads])

  const filteredLeads = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const matched = leads.filter((lead) => {
      if (activeStage !== 'All' && lead.stage !== activeStage) return false
      if (!query) return true

      const searchable = [
        lead.company,
        lead.contact,
        lead.role,
        lead.location,
        lead.email,
        lead.summary,
        lead.category,
        lead.nextStep,
        ...Object.values(lead.extraFields),
      ]
        .join(' ')
        .toLowerCase()

      return searchable.includes(query)
    })

    return [...matched].sort((a, b) => {
      if (sortBy === 'score-desc') {
        const sa = a.score ?? -1
        const sb = b.score ?? -1
        if (sb !== sa) return sb - sa
        return b.date.localeCompare(a.date)
      }
      if (sortBy === 'date-desc') {
        return b.date.localeCompare(a.date)
      }
      return a.company.localeCompare(b.company)
    })
  }, [leads, activeStage, searchQuery, sortBy])

  const handleImportLeads = (
    incoming: Lead[],
    mode: 'replace' | 'append',
    fileName: string
  ) => {
    if (mode === 'replace') {
      setLeads(incoming)
      setSourceLabel(fileName)
      setActiveStage('All')
    } else {
      setLeads((prev) => [...incoming, ...prev])
      setSourceLabel((prev) => (prev ? `${prev} + ${fileName}` : fileName))
    }

    setAnnouncement(`Imported ${incoming.length} leads from ${fileName}.`)
    if (consent === 'accepted') {
      try {
        track('csv_imported', { count: incoming.length, mode })
      } catch {
        // Ignore analytics dispatch errors in non-Vercel environments
      }
    }
  }

  const handleStageChange = (id: string, stage: LeadStage) => {
    setLeads((prev) =>
      prev.map((lead) => (lead.id === id ? { ...lead, stage } : lead))
    )
    setAnnouncement(`Moved lead to ${stage}.`)
  }

  const handleNextStepChange = (id: string, nextStep: string) => {
    setLeads((prev) =>
      prev.map((lead) => (lead.id === id ? { ...lead, nextStep } : lead))
    )
    setAnnouncement('Updated next step.')
  }

  const handleDeleteLead = (id: string) => {
    setLeads((prev) => prev.filter((lead) => lead.id !== id))
    setAnnouncement('Removed lead from pipeline.')
  }

  const handleClearWorkspace = () => {
    setLeads([])
    setSourceLabel('')
    setActiveStage('All')
    setSearchQuery('')
    setAnnouncement('Cleared all leads from workspace.')
  }

  const handleCopyForSheets = async () => {
    if (filteredLeads.length === 0) return
    const tsv = serializeLeadsToTsv(filteredLeads)
    try {
      await navigator.clipboard.writeText(tsv)
      setCopiedSheets(true)
      setAnnouncement(
        `Copied ${filteredLeads.length} leads for Google Sheets.`
      )
      window.setTimeout(() => setCopiedSheets(false), 2000)
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  }

  const handleDownloadCsv = () => {
    if (filteredLeads.length === 0) return
    const csv = serializeLeadsToCsv(filteredLeads)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const stamp = new Date().toISOString().slice(0, 10)
    link.download = `lead-desk-pipeline-${stamp}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAnnouncement(`Downloaded ${filteredLeads.length} leads as CSV.`)
  }

  const handlePrimaryCta = () => {
    const fileInput = document.getElementById('csv-file-input')
    const panel = document.getElementById('csv-ingestion')
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    fileInput?.click()
  }

  const handleAcceptConsent = () => {
    saveCookieConsent('accepted')
    setConsent('accepted')
    setShowConsentDialog(false)
  }

  const handleRejectConsent = () => {
    saveCookieConsent('essential')
    setConsent('essential')
    setShowConsentDialog(false)
  }

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark'
    setPullCurtainKey((prev) => prev + 1)
    window.setTimeout(() => {
      setTheme(nextTheme)
      setAnnouncement(`Switched to ${nextTheme} mode.`)
    }, 220)
  }

  const parallaxOffset = Math.min(scrollY * 0.08, 60)

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <EditorialCursor />

      {pullCurtainKey > 0 && (
        <div
          key={pullCurtainKey}
          className="theme-pull-curtain"
          aria-hidden="true"
        >
          <div className="theme-pull-curtain-edge living-gradient-line" />
        </div>
      )}

      <div
        className="ambient-backdrop"
        aria-hidden="true"
        style={{ transform: `translate3d(0, ${-parallaxOffset}px, 0)` }}
      >
        <div className="ambient-orb ambient-orb--primary" />
        <div className="ambient-orb ambient-orb--secondary" />
      </div>
      <div className="grain-overlay" aria-hidden="true" />

      <div className="page-container">
        <header className="top-nav">
          <a
            href="/"
            className="brand-mark"
            style={{ textDecoration: 'none' }}
            onClick={(e) => {
              e.preventDefault()
              navigate('/')
            }}
          >
            <span className="brand-dot living-gradient-surface" aria-hidden="true" />
            <span>Lead Desk · CSV Architecture</span>
          </a>

          <div className="nav-meta">
            <span className="nav-source-pill">
              {leads.length === 0
                ? 'No CSV loaded'
                : `${leads.length} ${leads.length === 1 ? 'lead' : 'leads'}${sourceLabel ? ` · ${sourceLabel}` : ''}`}
            </span>

            {leads.length > 0 && currentRoute === 'home' && (
              <button
                type="button"
                className="btn-link-subtle"
                onClick={handleClearWorkspace}
              >
                <RotateCcw size={12} aria-hidden="true" />
                <span>Clear all</span>
              </button>
            )}

            <ThemeToggle theme={theme} onToggle={handleToggleTheme} />
          </div>
        </header>

        {currentRoute === 'home' ? (
          <>
            <section className="hero-section" aria-label="Pipeline Overview">
              <div>
                <div className="hero-eyebrow">Editorial Revenue Workspace</div>
                <h1 className="hero-title">
                  Lead{' '}
                  <em className="living-gradient-text">Intelligence</em>
                </h1>
                <p className="hero-subtitle">
                  A quiet, high-contrast pipeline populated strictly by your CSV
                  files — track momentum, score intent, and export cleanly.
                </p>

                <div className="hero-cta-row">
                  <button
                    type="button"
                    className="btn-gradient living-gradient-surface"
                    onClick={handlePrimaryCta}
                  >
                    <Upload size={15} aria-hidden="true" />
                    <span>
                      {leads.length === 0 ? 'Upload CSV to begin' : 'Import new CSV'}
                    </span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>

                  <a
                    href="/#faq"
                    className="btn-ghost"
                    style={{ textDecoration: 'none' }}
                    onClick={(e) => {
                      e.preventDefault()
                      navigate('/#faq')
                    }}
                  >
                    How it works (FAQ)
                  </a>
                </div>
              </div>

              <div className="kpi-strip" aria-label="Pipeline metrics">
                <div className="kpi-cell">
                  <div className="kpi-value">{kpis.total}</div>
                  <div className="kpi-label">Leads</div>
                </div>
                <div className="kpi-cell">
                  <div
                    className={`kpi-value ${kpis.hot > 0 ? 'living-gradient-text' : ''}`}
                  >
                    {kpis.hot}
                  </div>
                  <div className="kpi-label">Hot</div>
                </div>
                <div className="kpi-cell">
                  <div className="kpi-value">{kpis.inTalks}</div>
                  <div className="kpi-label">In Talks</div>
                </div>
                <div className="kpi-cell">
                  <div className="kpi-value">{kpis.won}</div>
                  <div className="kpi-label">Won</div>
                </div>
              </div>
            </section>

            <main id="main-content" className="workspace-grid">
              <CsvIngestionPanel
                hasExistingLeads={leads.length > 0}
                onImportLeads={handleImportLeads}
              />

              <section className="pipeline-column" aria-label="Lead Pipeline">
                <div className="panel-heading-row" style={{ marginBottom: '1rem' }}>
                  <h2 className="section-title">Pipeline</h2>
                  <span className="section-kicker">
                    {filteredLeads.length} shown
                  </span>
                </div>

                <div className="pipeline-toolbar">
                  <div className="search-wrap">
                    <Search size={15} className="search-icon" aria-hidden="true" />
                    <input
                      id="pipeline-search"
                      name="pipeline-search"
                      type="text"
                      className="search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search company, contact, need..."
                      aria-label="Search leads"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="search-clear"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery('')}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="toolbar-actions">
                    <select
                      id="pipeline-sort"
                      name="pipeline-sort"
                      aria-label="Sort leads"
                      className="editorial-select sort-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                    >
                      <option value="score-desc">Sort · Score ↓</option>
                      <option value="date-desc">Sort · Recent ↓</option>
                      <option value="company-asc">Sort · Name A–Z</option>
                    </select>

                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={filteredLeads.length === 0}
                      onClick={() => void handleCopyForSheets()}
                    >
                      {copiedSheets ? (
                        <Check size={13} aria-hidden="true" />
                      ) : (
                        <Copy size={13} aria-hidden="true" />
                      )}
                      <span>{copiedSheets ? 'Copied' : 'Copy for Sheets'}</span>
                    </button>

                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={filteredLeads.length === 0}
                      onClick={handleDownloadCsv}
                    >
                      <Download size={13} aria-hidden="true" />
                      <span>Download CSV</span>
                    </button>
                  </div>
                </div>

                <div className="stage-tabs" role="tablist" aria-label="Pipeline stages">
                  {(['All', ...STAGES] as const).map((stage) => {
                    const isActive = activeStage === stage
                    return (
                      <button
                        key={stage}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`stage-tab ${isActive ? 'stage-tab--active' : ''}`}
                        onClick={() => setActiveStage(stage)}
                      >
                        <span>{stage}</span>
                        <span className="stage-tab-count">{stageCounts[stage]}</span>
                        {isActive && (
                          <span
                            className="stage-tab-indicator living-gradient-line"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>

                {leads.length === 0 ? (
                  <div className="empty-stage">
                    <h3 className="empty-headline">
                      Awaiting your first{' '}
                      <em className="living-gradient-text">dataset.</em>
                    </h3>
                    <p className="empty-body">
                      No preloaded or synthetic leads exist here. Drop a{' '}
                      <code>.csv</code> file into the ingestion column to
                      populate your pipeline.
                    </p>
                  </div>
                ) : filteredLeads.length === 0 ? (
                  <div className="empty-stage">
                    <h3 className="empty-headline" style={{ fontSize: '2rem' }}>
                      No matching{' '}
                      <em className="living-gradient-text">records.</em>
                    </h3>
                    <p className="empty-body">
                      Adjust your active stage filter or search query to inspect
                      leads in the workspace.
                    </p>
                    <div style={{ marginTop: '1.25rem' }}>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => {
                          setActiveStage('All')
                          setSearchQuery('')
                        }}
                      >
                        Reset filters
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="lead-list">
                    {filteredLeads.map((lead, index) => (
                      <LeadRow
                        key={lead.id}
                        lead={lead}
                        index={index}
                        onStageChange={handleStageChange}
                        onNextStepChange={handleNextStepChange}
                        onDelete={handleDeleteLead}
                      />
                    ))}
                  </div>
                )}
              </section>
            </main>

            <FaqSection />
          </>
        ) : (
          <Suspense
            fallback={
              <main id="main-content" className="legal-page">
                <p style={{ color: 'var(--ivory-muted)' }}>Loading...</p>
              </main>
            }
          >
            {currentRoute === 'privacy' && <PrivacyPage onNavigate={navigate} />}
            {currentRoute === 'terms' && <TermsPage onNavigate={navigate} />}
            {currentRoute === 'notFound' && <NotFoundPage onNavigate={navigate} />}
          </Suspense>
        )}

        <SiteFooter
          onNavigate={navigate}
          onOpenCookiePreferences={() => setShowConsentDialog(true)}
        />
      </div>

      <CookieConsent
        visible={showConsentDialog}
        onAccept={handleAcceptConsent}
        onReject={handleRejectConsent}
        onNavigatePrivacy={() => {
          setShowConsentDialog(false)
          navigate('/privacy')
        }}
      />

      {consent === 'accepted' && <Analytics />}
    </div>
  )
}

export default App
