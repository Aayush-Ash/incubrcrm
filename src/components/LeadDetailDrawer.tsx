import { useEffect, useState } from 'react'
import { ArrowUpRight, Trash2, X } from 'lucide-react'
import {
  HOT_SCORE_THRESHOLD,
  LEAD_TYPE_PRESETS,
  STAGES,
  type Lead,
  type LeadStage,
  type PriorityLevel,
} from '../types/lead'
import { toSafeExternalUrl } from '../utils/url'

interface LeadDetailDrawerProps {
  lead: Lead
  onClose: () => void
  onSave: (updated: Lead) => void
  onDelete: (id: string) => void
}

function scoreToPriority(score: number | null): PriorityLevel {
  if (score === null) return 'none'
  if (score >= HOT_SCORE_THRESHOLD) return 'hot'
  if (score >= 40) return 'warm'
  return 'standard'
}

function priorityToScore(priority: PriorityLevel, currentScore: number | null): number | null {
  if (priority === 'none') return null
  if (priority === 'hot') {
    return currentScore !== null && currentScore >= HOT_SCORE_THRESHOLD
      ? currentScore
      : 85
  }
  if (priority === 'warm') {
    return currentScore !== null && currentScore >= 40 && currentScore < HOT_SCORE_THRESHOLD
      ? currentScore
      : 55
  }
  return currentScore !== null && currentScore < 40 ? currentScore : 25
}

export function LeadDetailDrawer({
  lead,
  onClose,
  onSave,
  onDelete,
}: LeadDetailDrawerProps) {
  const [draft, setDraft] = useState<Lead>(() => ({
    ...lead,
    phone: lead.phone ?? '',
    website: lead.website ?? '',
    linkedinUrl: lead.linkedinUrl ?? '',
    approach: lead.approach ?? '',
    extraFields: { ...lead.extraFields },
  }))

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const safeWebsite = toSafeExternalUrl(draft.website)
  const safeLinkedIn = toSafeExternalUrl(draft.linkedinUrl)
  const priority = scoreToPriority(draft.score)
  const extraEntries = Object.entries(draft.extraFields)

  const handlePriorityChange = (nextPriority: PriorityLevel) => {
    setDraft((prev) => ({
      ...prev,
      score: priorityToScore(nextPriority, prev.score),
    }))
  }

  const handleScoreChange = (raw: string) => {
    if (!raw.trim()) {
      setDraft((prev) => ({ ...prev, score: null }))
      return
    }
    const parsed = Number(raw)
    if (Number.isNaN(parsed)) return
    const clamped = Math.max(0, Math.min(100, Math.round(parsed)))
    setDraft((prev) => ({ ...prev, score: clamped }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      ...draft,
      company: draft.company.trim() || draft.contact.trim() || 'Untitled Lead',
      contact: draft.contact.trim(),
      role: draft.role.trim(),
      location: draft.location.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      website: draft.website.trim(),
      linkedinUrl: draft.linkedinUrl.trim(),
      summary: draft.summary.trim(),
      approach: draft.approach.trim(),
      category: draft.category.trim(),
      nextStep: draft.nextStep.trim(),
      date: draft.date.trim() || lead.date,
    })
  }

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside
        className="lead-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-lead-title"
      >
        <div className="drawer-header">
          <div style={{ minWidth: 0 }}>
            <h2 id="drawer-lead-title" className="drawer-title">
              {draft.company || 'Untitled Lead'}
            </h2>
            <div className="drawer-subtitle">
              Imported from {lead.sourceFile || 'CSV'} on {lead.date}
            </div>
            {safeWebsite && (
              <a
                href={safeWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="drawer-website-link living-gradient-text"
              >
                <span>Website</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
          </div>

          <button
            type="button"
            className="btn-ghost"
            onClick={onClose}
            aria-label="Close lead details"
          >
            <X size={14} aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        <form className="drawer-form" onSubmit={handleSubmit}>
          <div className="drawer-body">
            <div className="drawer-field">
              <label htmlFor="drawer-company" className="drawer-label">
                Company
              </label>
              <input
                id="drawer-company"
                name="company"
                type="text"
                className="drawer-input"
                value={draft.company}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, company: e.target.value }))
                }
              />
            </div>

            <div className="drawer-two-col">
              <div className="drawer-field">
                <label htmlFor="drawer-contact" className="drawer-label">
                  Contact Name
                </label>
                <input
                  id="drawer-contact"
                  name="contact"
                  type="text"
                  className="drawer-input"
                  value={draft.contact}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, contact: e.target.value }))
                  }
                />
              </div>

              <div className="drawer-field">
                <label htmlFor="drawer-role" className="drawer-label">
                  Title
                </label>
                <input
                  id="drawer-role"
                  name="role"
                  type="text"
                  className="drawer-input"
                  value={draft.role}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, role: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="drawer-two-col">
              <div className="drawer-field">
                <label htmlFor="drawer-location" className="drawer-label">
                  Country / HQ
                </label>
                <input
                  id="drawer-location"
                  name="location"
                  type="text"
                  className="drawer-input"
                  value={draft.location}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, location: e.target.value }))
                  }
                />
              </div>

              <div className="drawer-field">
                <label htmlFor="drawer-stage" className="drawer-label">
                  Stage
                </label>
                <select
                  id="drawer-stage"
                  name="stage"
                  className="drawer-input drawer-select"
                  value={draft.stage}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      stage: e.target.value as LeadStage,
                    }))
                  }
                >
                  {STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="drawer-two-col">
              <div className="drawer-field">
                <label htmlFor="drawer-priority" className="drawer-label">
                  Priority
                </label>
                <select
                  id="drawer-priority"
                  name="priority"
                  className="drawer-input drawer-select"
                  value={priority}
                  onChange={(e) =>
                    handlePriorityChange(e.target.value as PriorityLevel)
                  }
                >
                  <option value="hot">Hot (≥ 70)</option>
                  <option value="warm">Warm (40–69)</option>
                  <option value="standard">Standard (&lt; 40)</option>
                  <option value="none">Unscored</option>
                </select>
              </div>

              <div className="drawer-field">
                <label htmlFor="drawer-category" className="drawer-label">
                  Lead Type
                </label>
                <input
                  id="drawer-category"
                  name="category"
                  type="text"
                  list="lead-type-presets"
                  className="drawer-input"
                  placeholder="e.g. Brand - Tier A, Partner"
                  value={draft.category}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, category: e.target.value }))
                  }
                />
                <datalist id="lead-type-presets">
                  {LEAD_TYPE_PRESETS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="drawer-two-col">
              <div className="drawer-field">
                <label htmlFor="drawer-score" className="drawer-label">
                  Score (0–100)
                </label>
                <input
                  id="drawer-score"
                  name="score"
                  type="number"
                  min={0}
                  max={100}
                  className="drawer-input"
                  placeholder="—"
                  value={draft.score ?? ''}
                  onChange={(e) => handleScoreChange(e.target.value)}
                />
              </div>

              <div className="drawer-field">
                <label htmlFor="drawer-date" className="drawer-label">
                  Signal Date
                </label>
                <input
                  id="drawer-date"
                  name="date"
                  type="text"
                  className="drawer-input"
                  placeholder="YYYY-MM-DD"
                  value={draft.date}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, date: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="drawer-two-col">
              <div className="drawer-field">
                <label htmlFor="drawer-email" className="drawer-label">
                  Email
                </label>
                <input
                  id="drawer-email"
                  name="email"
                  type="email"
                  className="drawer-input"
                  value={draft.email}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, email: e.target.value }))
                  }
                />
              </div>

              <div className="drawer-field">
                <label htmlFor="drawer-phone" className="drawer-label">
                  Phone
                </label>
                <input
                  id="drawer-phone"
                  name="phone"
                  type="tel"
                  className="drawer-input"
                  value={draft.phone}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, phone: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="drawer-two-col">
              <div className="drawer-field">
                <div className="drawer-label-row">
                  <label htmlFor="drawer-linkedin" className="drawer-label">
                    LinkedIn URL
                  </label>
                  {safeLinkedIn && (
                    <a
                      href={safeLinkedIn}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="drawer-inline-link"
                    >
                      Open <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  )}
                </div>
                <input
                  id="drawer-linkedin"
                  name="linkedinUrl"
                  type="url"
                  className="drawer-input"
                  placeholder="https://linkedin.com/in/..."
                  value={draft.linkedinUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      linkedinUrl: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="drawer-field">
                <div className="drawer-label-row">
                  <label htmlFor="drawer-website" className="drawer-label">
                    Website
                  </label>
                  {safeWebsite && (
                    <a
                      href={safeWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="drawer-inline-link"
                    >
                      Open <ArrowUpRight size={11} aria-hidden="true" />
                    </a>
                  )}
                </div>
                <input
                  id="drawer-website"
                  name="website"
                  type="url"
                  className="drawer-input"
                  placeholder="https://..."
                  value={draft.website}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, website: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="drawer-field">
              <label htmlFor="drawer-summary" className="drawer-label">
                Opportunity / Need
              </label>
              <textarea
                id="drawer-summary"
                name="summary"
                rows={3}
                className="drawer-input drawer-textarea"
                value={draft.summary}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, summary: e.target.value }))
                }
              />
            </div>

            <div className="drawer-field">
              <label htmlFor="drawer-approach" className="drawer-label">
                How to Approach
              </label>
              <textarea
                id="drawer-approach"
                name="approach"
                rows={3}
                className="drawer-input drawer-textarea"
                placeholder="Notes on outreach angle or sequence..."
                value={draft.approach}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, approach: e.target.value }))
                }
              />
            </div>

            <div className="drawer-field">
              <label htmlFor="drawer-next-step" className="drawer-label">
                Next Step
              </label>
              <input
                id="drawer-next-step"
                name="nextStep"
                type="text"
                className="drawer-input"
                placeholder="Immediate follow-up action..."
                value={draft.nextStep}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, nextStep: e.target.value }))
                }
              />
            </div>

            {extraEntries.length > 0 && (
              <div className="drawer-extra-section">
                <div className="drawer-label" style={{ marginBottom: '0.65rem' }}>
                  Additional CSV Columns
                </div>
                <div className="drawer-two-col">
                  {extraEntries.map(([key, val]) => (
                    <div key={key} className="drawer-field">
                      <label
                        htmlFor={`drawer-extra-${key}`}
                        className="drawer-label"
                      >
                        {key}
                      </label>
                      <input
                        id={`drawer-extra-${key}`}
                        type="text"
                        className="drawer-input"
                        value={val}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            extraFields: {
                              ...prev.extraFields,
                              [key]: e.target.value,
                            },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="drawer-footer">
            <button
              type="button"
              className="btn-danger-ghost"
              onClick={() => {
                onDelete(lead.id)
                onClose()
              }}
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Delete</span>
            </button>

            <div className="drawer-footer-right">
              <button type="button" className="btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn-gradient living-gradient-surface"
              >
                Save lead
              </button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  )
}
