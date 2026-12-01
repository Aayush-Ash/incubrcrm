import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react'
import { signInUser, signUpUser, type AuthSession } from '../utils/auth'

interface AuthPageProps {
  redirectNotice?: boolean
  onAuthenticated: (session: AuthSession) => void
  onNavigate: (path: string) => void
}

export function AuthPage({
  redirectNotice = false,
  onAuthenticated,
  onNavigate,
}: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleModeChange = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode)
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const session =
        mode === 'signup'
          ? await signUpUser({ name, email, password })
          : await signInUser({ email, password })
      onAuthenticated(session)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main id="main-content" className="auth-page">
      <div className="auth-grid">
        <div className="auth-editorial">
          <div className="hero-eyebrow">Protected Workspace · Local Auth</div>
          <h1 className="auth-title">
            {mode === 'signin' ? (
              <>
                Enter the <em className="living-gradient-text">Desk.</em>
              </>
            ) : (
              <>
                Create your <em className="living-gradient-text">Access.</em>
              </>
            )}
          </h1>
          <p className="auth-copy">
            {redirectNotice
              ? 'Sign in or create a local account to access your private CSV pipeline at /workspace.'
              : 'Each account keeps its own isolated CSV workspace in your browser, protected with salted PBKDF2 Web Crypto hashing.'}
          </p>

          <div className="auth-security-note">
            <Lock size={14} aria-hidden="true" />
            <span>
              Zero external servers — credentials and CSV records remain inside
              this browser.
            </span>
          </div>
        </div>

        <section className="auth-card" aria-label="Authentication form">
          <div className="auth-tabs" role="tablist" aria-label="Auth mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`stage-tab ${mode === 'signin' ? 'stage-tab--active' : ''}`}
              onClick={() => handleModeChange('signin')}
            >
              <span>Sign in</span>
              {mode === 'signin' && (
                <span
                  className="stage-tab-indicator living-gradient-line"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`stage-tab ${mode === 'signup' ? 'stage-tab--active' : ''}`}
              onClick={() => handleModeChange('signup')}
            >
              <span>Create account</span>
              {mode === 'signup' && (
                <span
                  className="stage-tab-indicator living-gradient-line"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          <form
            className="auth-form"
            onSubmit={(e) => void handleSubmit(e)}
            noValidate
          >
            {mode === 'signup' && (
              <div className="auth-field">
                <label htmlFor="auth-name" className="auth-label">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  className="auth-input"
                  placeholder="Elena Vance"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email" className="auth-label">
                Email Address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                className="auth-input"
                placeholder="elena@studio.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password" className="auth-label">
                Password
              </label>
              <div className="auth-password-wrap">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  className="auth-input"
                  placeholder={
                    mode === 'signup' ? 'Minimum 8 characters' : 'Enter password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? (
                    <EyeOff size={15} aria-hidden="true" />
                  ) : (
                    <Eye size={15} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="csv-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-gradient living-gradient-surface"
              disabled={submitting}
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              <span>
                {submitting
                  ? 'Verifying...'
                  : mode === 'signin'
                    ? 'Sign in to Workspace'
                    : 'Create Account & Enter'}
              </span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </form>

          <div className="auth-card-footer">
            <a
              href="/"
              className="btn-link-subtle"
              onClick={(e) => {
                e.preventDefault()
                onNavigate('/')
              }}
            >
              Return to editorial home
            </a>
          </div>
        </section>
      </div>
    </main>
  )
}

export default AuthPage
