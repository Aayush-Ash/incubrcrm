import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { track } from '@vercel/analytics'
import { LogOut } from 'lucide-react'
import {
  CookieConsent,
  loadCookieConsent,
  saveCookieConsent,
  type CookieConsentStatus,
} from './components/CookieConsent'
import { EditorialCursor } from './components/EditorialCursor'
import { FaqSection } from './components/FaqSection'
import { SiteFooter } from './components/SiteFooter'
import { ThemeToggle, type ThemeMode } from './components/ThemeToggle'
import { HomePage } from './pages/HomePage'
import type { Lead, LeadStage } from './types/lead'
import {
  getActiveSession,
  getUserWorkspaceKeys,
  signOutUser,
  type AuthSession,
} from './utils/auth'
import { ROUTE_SEO, applyRouteSeo } from './utils/seo'

const WorkspacePage = lazy(() => import('./pages/WorkspacePage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const TermsPage = lazy(() => import('./pages/TermsPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

const STORAGE_THEME_KEY = 'lead-desk-theme-v1'

type AppRoute = 'home' | 'workspace' | 'auth' | 'privacy' | 'terms' | 'notFound'

function resolveRoute(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/'
  if (normalized === '/') return 'home'
  if (normalized === '/workspace') return 'workspace'
  if (normalized === '/auth') return 'auth'
  if (normalized === '/privacy') return 'privacy'
  if (normalized === '/terms') return 'terms'
  return 'notFound'
}

function loadUserLeads(userId: string | null): Lead[] {
  if (!userId) return []
  try {
    const { leadsKey } = getUserWorkspaceKeys(userId)
    const raw = localStorage.getItem(leadsKey)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Lead[]) : []
  } catch {
    return []
  }
}

function loadUserSource(userId: string | null): string {
  if (!userId) return ''
  try {
    const { sourceKey } = getUserWorkspaceKeys(userId)
    return localStorage.getItem(sourceKey) ?? ''
  } catch {
    return ''
  }
}

function loadStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(STORAGE_THEME_KEY)
    return val === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  )
  const [session, setSession] = useState<AuthSession | null>(getActiveSession)
  const [leads, setLeads] = useState<Lead[]>(() =>
    loadUserLeads(getActiveSession()?.userId ?? null)
  )
  const [sourceLabel, setSourceLabel] = useState<string>(() =>
    loadUserSource(getActiveSession()?.userId ?? null)
  )
  const [scrollY, setScrollY] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const [consent, setConsent] = useState<CookieConsentStatus>(loadCookieConsent)
  const [showConsentDialog, setShowConsentDialog] = useState<boolean>(
    () => loadCookieConsent() === null
  )
  const [theme, setTheme] = useState<ThemeMode>(loadStoredTheme)
  const [pullCurtainKey, setPullCurtainKey] = useState<number>(0)

  const rawRoute = resolveRoute(pathname)
  const isProtectedRedirect = rawRoute === 'workspace' && !session
  const currentRoute: AppRoute = isProtectedRedirect ? 'auth' : rawRoute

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
    if (!session) return
    try {
      const { leadsKey, sourceKey } = getUserWorkspaceKeys(session.userId)
      localStorage.setItem(leadsKey, JSON.stringify(leads))
      localStorage.setItem(sourceKey, sourceLabel)
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [leads, sourceLabel, session])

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

  const handleAuthenticated = (nextSession: AuthSession) => {
    setSession(nextSession)
    setLeads(loadUserLeads(nextSession.userId))
    setSourceLabel(loadUserSource(nextSession.userId))
    setAnnouncement(`Signed in as ${nextSession.name}.`)
    navigate('/workspace')
  }

  const handleSignOut = () => {
    signOutUser()
    setSession(null)
    setLeads([])
    setSourceLabel('')
    setAnnouncement('Signed out.')
    navigate('/')
  }

  const handleImportLeads = (
    incoming: Lead[],
    mode: 'replace' | 'append',
    fileName: string
  ) => {
    if (mode === 'replace') {
      setLeads(incoming)
      setSourceLabel(fileName)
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

  const handleUpdateLead = (updated: Lead) => {
    setLeads((prev) =>
      prev.map((lead) => (lead.id === updated.id ? updated : lead))
    )
    setAnnouncement(`Saved updates to ${updated.company}.`)
  }

  const handleClearWorkspace = () => {
    setLeads([])
    setSourceLabel('')
    setAnnouncement('Cleared all leads from workspace.')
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
            <span
              className="brand-dot living-gradient-surface"
              aria-hidden="true"
            />
            <span>Lead Desk · Editorial</span>
          </a>

          <nav className="nav-meta" aria-label="Primary navigation">
            <a
              href="/workspace"
              className={`nav-link ${rawRoute === 'workspace' ? 'nav-link--active' : ''}`}
              onClick={(e) => {
                e.preventDefault()
                navigate('/workspace')
              }}
            >
              Workspace
            </a>

            {currentRoute === 'workspace' && (
              <span className="nav-source-pill">
                {leads.length === 0
                  ? 'No CSV loaded'
                  : `${leads.length} ${leads.length === 1 ? 'lead' : 'leads'}${sourceLabel ? ` · ${sourceLabel}` : ''}`}
              </span>
            )}

            {session ? (
              <>
                <span className="nav-user-pill" title={session.email}>
                  {session.name}
                </span>
                <button
                  type="button"
                  className="btn-link-subtle"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                >
                  <LogOut size={12} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <a
                href="/auth"
                className={`nav-link ${currentRoute === 'auth' ? 'nav-link--active' : ''}`}
                onClick={(e) => {
                  e.preventDefault()
                  navigate('/auth')
                }}
              >
                Sign in
              </a>
            )}

            <ThemeToggle theme={theme} onToggle={handleToggleTheme} />
          </nav>
        </header>

        {currentRoute === 'home' ? (
          <>
            <HomePage
              onNavigate={navigate}
              onOpenFaq={() => navigate('/#faq')}
            />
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
            {currentRoute === 'workspace' && session && (
              <WorkspacePage
                leads={leads}
                onImportLeads={handleImportLeads}
                onUpdateLead={handleUpdateLead}
                onStageChange={handleStageChange}
                onNextStepChange={handleNextStepChange}
                onDeleteLead={handleDeleteLead}
                onClearWorkspace={handleClearWorkspace}
                onAnnounce={setAnnouncement}
              />
            )}
            {currentRoute === 'auth' && (
              <AuthPage
                redirectNotice={isProtectedRedirect}
                onAuthenticated={handleAuthenticated}
                onNavigate={navigate}
              />
            )}
            {currentRoute === 'privacy' && <PrivacyPage onNavigate={navigate} />}
            {currentRoute === 'terms' && <TermsPage onNavigate={navigate} />}
            {currentRoute === 'notFound' && (
              <NotFoundPage onNavigate={navigate} />
            )}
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
