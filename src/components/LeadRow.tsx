import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Pencil,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import {
  HOT_SCORE_THRESHOLD,
  NEXT_STAGE,
  STAGES,
  type Lead,
  type LeadStage,
} from '../types/lead'
import { toSafeExternalUrl } from '../utils/url'

interface LeadRowProps {
  lead: Lead
  index: number
  onSelect: (id: string) => void
  onStageChange: (id: string, stage: LeadStage) => void
  onNextStepChange: (id: string, nextStep: string) => void
  onDelete: (id: string) => void
}

function getMonogram(company: string, contact: string): string {
  const source = (company || contact || 'LD').trim()
  const words = source.split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function LeadRow({
  lead,
  index,
  onSelect,
  onStageChange,
  onNextStepChange,
  onDelete,
}: LeadRowProps) {
  const [editingNext, setEditingNext] = useState(false)
  const [draftNext, setDraftNext] = useState(lead.nextStep)
  const [showExtras, setShowExtras] = useState(false)

  const isHot = lead.score !== null && lead.score >= HOT_SCORE_THRESHOLD
  const nextStage = NEXT_STAGE[lead.stage]
  const extraEntries = Object.entries(lead.extraFields)
  const safeWebsite = toSafeExternalUrl(lead.website)
  const safeLinkedIn = toSafeExternalUrl(lead.linkedinUrl)

  const submetaParts = [lead.contact, lead.role, lead.location, lead.phone].filter(
    Boolean
  )

  const saveNextStep = () => {
    onNextStepChange(lead.id, draftNext.trim())
    setEditingNext(false)
  }

  return (
    <article
      className="lead-row"
      style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
    >
      <div
        className={`lead-accent-rail ${isHot ? 'lead-accent-rail--hot' : ''}`}
        aria-hidden="true"
      />

      <div className="lead-top">
        <div className="lead-identity">
          <div className="lead-monogram" aria-hidden="true">
            {getMonogram(lead.company, lead.contact)}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 className="lead-company">
              <button
                type="button"
                className="lead-company-btn"
                onClick={() => onSelect(lead.id)}
              >
                {lead.company}
              </button>
            </h3>
            {(submetaParts.length > 0 || lead.email) && (
              <div className="lead-submeta">
                {submetaParts.map((part, idx) => (
                  <span key={`${part}-${idx}`}>
                    {idx > 0 && (
                      <span style={{ opacity: 0.4, marginRight: '0.4rem' }}>·</span>
                    )}
                    {part}
                  </span>
                ))}
                {lead.email && (
                  <>
                    {submetaParts.length > 0 && (
                      <span style={{ opacity: 0.4 }}>·</span>
                    )}
                    <a
                      href={`mailto:${lead.email}`}
                      style={{
                        color: 'var(--ivory-muted)',
                        textDecoration: 'underline',
                        textDecorationColor: 'var(--hairline-strong)',
                        textUnderlineOffset: '3px',
                      }}
                    >
                      {lead.email}
                    </a>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <time className="lead-date" dateTime={lead.date}>
          {lead.date}
        </time>
      </div>

      {lead.summary && <p className="lead-summary">{lead.summary}</p>}

      <div className="lead-badges">
        <span className="pill">{lead.stage}</span>

        {lead.score !== null && (
          <span className={`pill ${isHot ? 'pill--hot' : ''}`}>
            {isHot && (
              <span
                className="pill-dot living-gradient-surface"
                aria-hidden="true"
              />
            )}
            <span className={isHot ? 'living-gradient-text' : undefined}>
              {isHot ? `Hot · ${lead.score}` : `Score · ${lead.score}`}
            </span>
          </span>
        )}

        {lead.category && <span className="pill">{lead.category}</span>}

        {safeWebsite && (
          <a
            href={safeWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="pill pill--link"
          >
            <span>Website</span>
            <ArrowUpRight size={11} aria-hidden="true" />
          </a>
        )}

        {safeLinkedIn && (
          <a
            href={safeLinkedIn}
            target="_blank"
            rel="noopener noreferrer"
            className="pill pill--link"
          >
            <span>LinkedIn</span>
            <ArrowUpRight size={11} aria-hidden="true" />
          </a>
        )}

        {extraEntries.length > 0 && (
          <button
            type="button"
            className="pill"
            style={{ cursor: 'pointer' }}
            onClick={() => setShowExtras((prev) => !prev)}
          >
            {showExtras
              ? 'Hide extra columns'
              : `+${extraEntries.length} CSV ${extraEntries.length === 1 ? 'column' : 'columns'}`}
          </button>
        )}
      </div>

      {showExtras && extraEntries.length > 0 && (
        <div className="lead-extra-grid">
          {extraEntries.map(([key, value]) => (
            <div key={key}>
              <div className="extra-item-key">{key}</div>
              <div className="extra-item-val">{value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="lead-next-row">
        <span className="next-tag">Next</span>
        {editingNext ? (
          <form
            className="next-edit-form"
            onSubmit={(e) => {
              e.preventDefault()
              saveNextStep()
            }}
          >
            <input
              id={`next-step-${lead.id}`}
              name={`next-step-${lead.id}`}
              type="text"
              className="next-edit-input"
              value={draftNext}
              autoFocus
              placeholder="Define next action..."
              onChange={(e) => setDraftNext(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setDraftNext(lead.nextStep)
                  setEditingNext(false)
                }
              }}
            />
            <button
              type="submit"
              className="btn-link-subtle"
              aria-label="Save next step"
              style={{ color: 'var(--ivory)' }}
            >
              <Check size={14} />
            </button>
            <button
              type="button"
              className="btn-link-subtle"
              aria-label="Cancel editing next step"
              onClick={() => {
                setDraftNext(lead.nextStep)
                setEditingNext(false)
              }}
            >
              <X size={14} />
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="next-text-btn"
            onClick={() => {
              setDraftNext(lead.nextStep)
              setEditingNext(true)
            }}
          >
            <span>{lead.nextStep || 'Add next step'}</span>
            <Pencil size={11} style={{ opacity: 0.45 }} />
          </button>
        )}
      </div>

      <div className="lead-controls">
        <div className="lead-controls-left">
          <select
            id={`stage-${lead.id}`}
            name={`stage-${lead.id}`}
            aria-label={`Stage for ${lead.company}`}
            className="editorial-select stage-select-inline"
            value={lead.stage}
            onChange={(e) => onStageChange(lead.id, e.target.value as LeadStage)}
          >
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>

          {nextStage && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onStageChange(lead.id, nextStage)}
            >
              <span>Move to {nextStage}</span>
              <ArrowRight size={13} />
            </button>
          )}

          {lead.stage !== 'Lost' ? (
            <button
              type="button"
              className="btn-link-subtle"
              onClick={() => onStageChange(lead.id, 'Lost')}
            >
              Mark lost
            </button>
          ) : (
            <button
              type="button"
              className="btn-link-subtle"
              onClick={() => onStageChange(lead.id, 'New')}
            >
              Reopen
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <button
            type="button"
            className="btn-link-subtle"
            onClick={() => onSelect(lead.id)}
          >
            <SlidersHorizontal size={12} aria-hidden="true" />
            <span>Details</span>
          </button>

          <button
            type="button"
            className="btn-link-subtle"
            aria-label={`Remove ${lead.company}`}
            onClick={() => onDelete(lead.id)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </article>
  )
}
