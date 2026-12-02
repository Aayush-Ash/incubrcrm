import { useMemo, useState } from 'react'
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
import { CsvIngestionPanel } from '../components/CsvIngestionPanel'
import { LeadDetailDrawer } from '../components/LeadDetailDrawer'
import { LeadRow } from '../components/LeadRow'
import {
  HOT_SCORE_THRESHOLD,
  IN_TALKS_STAGES,
  STAGES,
  type Lead,
  type LeadStage,
  type SortOption,
} from '../types/lead'
import { serializeLeadsToCsv, serializeLeadsToTsv } from '../utils/csv'

interface WorkspacePageProps {
  leads: Lead[]
  onImportLeads: (
    leads: Lead[],
    mode: 'replace' | 'append',
    fileName: string
  ) => void
  onUpdateLead: (updated: Lead) => void
  onStageChange: (id: string, stage: LeadStage) => void
  onNextStepChange: (id: string, nextStep: string) => void
  onDeleteLead: (id: string) => void
  onClearWorkspace: () => void
  onAnnounce: (message: string) => void
}

export function WorkspacePage({
  leads,
  onImportLeads,
  onUpdateLead,
  onStageChange,
  onNextStepChange,
  onDeleteLead,
  onClearWorkspace,
  onAnnounce,
}: WorkspacePageProps) {
  const [activeStage, setActiveStage] = useState<'All' | LeadStage>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('score-desc')
  const [copiedSheets, setCopiedSheets] = useState(false)
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null)

  const selectedLead = useMemo(
    () => leads.find((lead) => lead.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  )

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
        lead.phone,
        lead.website,
        lead.linkedinUrl,
        lead.summary,
        lead.approach,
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

  const handleImport = (
    incoming: Lead[],
    mode: 'replace' | 'append',
    fileName: string
  ) => {
    if (mode === 'replace') {
      setActiveStage('All')
    }
    onImportLeads(incoming, mode, fileName)
  }

  const handleClear = () => {
    setActiveStage('All')
    setSearchQuery('')
    onClearWorkspace()
  }

  const handleCopyForSheets = async () => {
    if (filteredLeads.length === 0) return
    const tsv = serializeLeadsToTsv(filteredLeads)
    try {
      await navigator.clipboard.writeText(tsv)
      setCopiedSheets(true)
      onAnnounce(`Copied ${filteredLeads.length} leads for Google Sheets.`)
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
    onAnnounce(`Downloaded ${filteredLeads.length} leads as CSV.`)
  }

  const handlePrimaryCta = () => {
    const fileInput = document.getElementById('csv-file-input')
    const panel = document.getElementById('csv-ingestion')
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    fileInput?.click()
  }

  return (
    <>
      <section className="hero-section" aria-label="Pipeline Overview">
        <div>
          <div className="hero-eyebrow">Editorial Revenue Workspace</div>
          <h1 className="hero-title">
            Lead <em className="living-gradient-text">Intelligence</em>
          </h1>
          <p className="hero-subtitle">
            A quiet, high-contrast pipeline populated strictly by your CSV files
            — track momentum, score intent, and export cleanly.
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

            {leads.length > 0 && (
              <button
                type="button"
                className="btn-ghost"
                onClick={handleClear}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Clear all</span>
              </button>
            )}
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
          onImportLeads={handleImport}
        />

        <section className="pipeline-column" aria-label="Lead Pipeline">
          <div className="panel-heading-row" style={{ marginBottom: '1rem' }}>
            <h2 className="section-title">Pipeline</h2>
            <span className="section-kicker">{filteredLeads.length} shown</span>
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
                <code>.csv</code> file into the ingestion column to populate
                your pipeline.
              </p>
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="empty-stage">
              <h3 className="empty-headline" style={{ fontSize: '2rem' }}>
                No matching{' '}
                <em className="living-gradient-text">records.</em>
              </h3>
              <p className="empty-body">
                Adjust your active stage filter or search query to inspect leads
                in the workspace.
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
                  onSelect={setSelectedLeadId}
                  onStageChange={onStageChange}
                  onNextStepChange={onNextStepChange}
                  onDelete={onDeleteLead}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {selectedLead && (
        <LeadDetailDrawer
          key={selectedLead.id}
          lead={selectedLead}
          onClose={() => setSelectedLeadId(null)}
          onSave={(updated) => {
            onUpdateLead(updated)
            setSelectedLeadId(null)
          }}
          onDelete={onDeleteLead}
        />
      )}
    </>
  )
}

export default WorkspacePage
