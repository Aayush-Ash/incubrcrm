import { useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react'
import type { ColumnMapping, Lead, ParsedCsvData } from '../types/lead'
import {
  EMPTY_CSV_TEMPLATE,
  FIELD_DEFINITIONS,
  buildLeadsFromRows,
  parseCsvText,
  suggestColumnMapping,
} from '../utils/csv'

interface CsvIngestionPanelProps {
  hasExistingLeads: boolean
  onImportLeads: (leads: Lead[], mode: 'replace' | 'append', fileName: string) => void
}

export function CsvIngestionPanel({
  hasExistingLeads,
  onImportLeads,
}: CsvIngestionPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [staged, setStaged] = useState<ParsedCsvData | null>(null)
  const [mapping, setMapping] = useState<ColumnMapping | null>(null)
  const [showMapping, setShowMapping] = useState(false)
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace')

  const processFile = async (file: File) => {
    setError(null)

    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setError('Only .csv files are accepted. Please provide a valid CSV file.')
      return
    }

    try {
      const text = await file.text()
      const parsed = parseCsvText(text, file.name)

      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setError('This CSV file contains no lead rows to import.')
        setStaged(null)
        setMapping(null)
        return
      }

      const suggested = suggestColumnMapping(parsed.headers)
      setStaged(parsed)
      setMapping(suggested)
      const mappedCount = Object.values(suggested).filter(Boolean).length
      setShowMapping(mappedCount < 2)
    } catch {
      setError('Unable to read the CSV file. Check encoding and try again.')
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      void processFile(file)
    }
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void processFile(file)
    }
  }

  const handleConfirmImport = () => {
    if (!staged || !mapping) return
    const built = buildLeadsFromRows(staged, mapping)
    if (built.length === 0) {
      setError('No non-empty lead rows could be constructed from this CSV.')
      return
    }
    const effectiveMode = hasExistingLeads ? importMode : 'replace'
    onImportLeads(built, effectiveMode, staged.fileName)
    setStaged(null)
    setMapping(null)
    setShowMapping(false)
    setError(null)
  }

  const handleDownloadSchema = () => {
    const blob = new Blob([EMPTY_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'lead-desk-schema.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const mappedFieldCount = mapping
    ? Object.values(mapping).filter(Boolean).length
    : 0

  return (
    <aside
      id="csv-ingestion"
      className="ingestion-column"
      aria-label="CSV Lead Ingestion"
    >
      <div className="panel-heading-row">
        <h2 className="section-title">CSV Ingestion</h2>
        <span className="section-kicker">Source · Only</span>
      </div>

      <p className="ingestion-copy">
        Leads enter the pipeline exclusively from a{' '}
        <span className="living-gradient-text" style={{ fontWeight: 500 }}>
          .csv
        </span>{' '}
        file. Drop your export below to parse, map columns, and stage.
      </p>

      <input
        id="csv-file-input"
        name="csv-file-input"
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload CSV file"
        className={`dropzone ${isDragging ? 'dropzone--active' : ''}`}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <div className="dropzone-icon">
          <Upload size={17} strokeWidth={1.6} />
        </div>
        <div className="dropzone-title">
          {staged ? 'Drop another .csv to replace staging' : 'Drop a .csv file or click to browse'}
        </div>
        <div className="dropzone-hint">
          Supports comma, semicolon, or tab-separated CSV exports
        </div>
      </div>

      {error && (
        <div className="csv-error" role="alert">
          {error}
        </div>
      )}

      {staged && mapping && (
        <div className="staging-card">
          <div className="staging-header">
            <div style={{ display: 'flex', gap: '0.65rem', minWidth: 0 }}>
              <FileSpreadsheet
                size={18}
                strokeWidth={1.5}
                style={{ flexShrink: 0, marginTop: '0.15rem', color: 'var(--ivory-muted)' }}
              />
              <div style={{ minWidth: 0 }}>
                <div className="staging-filename">{staged.fileName}</div>
                <div className="staging-meta">
                  {staged.rows.length} {staged.rows.length === 1 ? 'row' : 'rows'} ·{' '}
                  {staged.headers.length} columns · {mappedFieldCount} auto-mapped
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-link-subtle"
              aria-label="Discard staged CSV"
              onClick={() => {
                setStaged(null)
                setMapping(null)
              }}
            >
              <X size={15} />
            </button>
          </div>

          <button
            type="button"
            className="mapping-toggle"
            onClick={() => setShowMapping((prev) => !prev)}
          >
            <span>Column mapping ({mappedFieldCount}/{FIELD_DEFINITIONS.length})</span>
            {showMapping ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showMapping && (
            <div className="mapping-grid">
              {FIELD_DEFINITIONS.map((field) => (
                <label key={field.key} className="mapping-row">
                  <span className="mapping-label">{field.label}</span>
                  <select
                    id={`map-${field.key}`}
                    name={`map-${field.key}`}
                    className="editorial-select"
                    value={mapping[field.key]}
                    onChange={(e) =>
                      setMapping((prev) =>
                        prev ? { ...prev, [field.key]: e.target.value } : prev
                      )
                    }
                  >
                    <option value="">— Unmapped —</option>
                    {staged.headers.map((header) => (
                      <option key={header} value={header}>
                        {header}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}

          {hasExistingLeads && (
            <div className="import-mode-row" role="group" aria-label="Import mode">
              <button
                type="button"
                className={`mode-chip ${importMode === 'replace' ? 'mode-chip--active' : ''}`}
                onClick={() => setImportMode('replace')}
              >
                Replace existing
              </button>
              <button
                type="button"
                className={`mode-chip ${importMode === 'append' ? 'mode-chip--active' : ''}`}
                onClick={() => setImportMode('append')}
              >
                Append to list
              </button>
            </div>
          )}

          <div className="staging-actions">
            <button
              type="button"
              className="btn-gradient living-gradient-surface"
              onClick={handleConfirmImport}
            >
              Import {staged.rows.length} {staged.rows.length === 1 ? 'lead' : 'leads'}
            </button>
          </div>
        </div>
      )}

      <div className="ingestion-footer">
        <button
          type="button"
          className="btn-link-subtle"
          onClick={handleDownloadSchema}
        >
          <Download size={13} />
          <span>Empty CSV header template</span>
        </button>
        <span className="section-kicker" style={{ letterSpacing: '0.14em' }}>
          Local · Private
        </span>
      </div>
    </aside>
  )
}
