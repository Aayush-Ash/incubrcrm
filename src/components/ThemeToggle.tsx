import { Moon, Sun } from 'lucide-react'

export type ThemeMode = 'dark' | 'light'

interface ThemeToggleProps {
  theme: ThemeMode
  onToggle: () => void
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isLight = theme === 'light'

  return (
    <button
      id="theme-toggle"
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={`Switch to ${isLight ? 'dark' : 'light'} mode`}
      className={`theme-pull-switch ${isLight ? 'theme-pull-switch--light' : 'theme-pull-switch--dark'}`}
      onClick={onToggle}
    >
      <span className="theme-pull-track" aria-hidden="true">
        <span className="theme-pull-thumb living-gradient-surface" />
      </span>

      <span className="theme-pull-viewport" aria-hidden="true">
        <span className="theme-pull-stack">
          <span className="theme-pull-item">
            <Moon size={12} strokeWidth={1.7} />
            <span>Dark</span>
          </span>
          <span className="theme-pull-item">
            <Sun size={12} strokeWidth={1.7} />
            <span>Light</span>
          </span>
        </span>
      </span>
    </button>
  )
}
