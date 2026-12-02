import type {
  ColumnMapping,
  Lead,
  LeadFieldKey,
  LeadStage,
  ParsedCsvData,
} from '../types/lead'

export const FIELD_DEFINITIONS: Array<{
  key: LeadFieldKey
  label: string
  aliases: string[]
}> = [
  {
    key: 'company',
    label: 'Company / Brand',
    aliases: [
      'company',
      'company name',
      'organization',
      'org',
      'brand',
      'account',
      'business',
      'client',
      'startup',
      'firm',
    ],
  },
  {
    key: 'contact',
    label: 'Contact Name',
    aliases: [
      'contact',
      'contact name',
      'name',
      'full name',
      'person',
      'founder',
      'lead name',
      'poc',
      'owner',
    ],
  },
  {
    key: 'role',
    label: 'Role / Title',
    aliases: [
      'role',
      'title',
      'job title',
      'position',
      'designation',
      'function',
    ],
  },
  {
    key: 'location',
    label: 'Location',
    aliases: [
      'location',
      'city',
      'country',
      'region',
      'hq',
      'headquarters',
      'geography',
      'market',
    ],
  },
  {
    key: 'email',
    label: 'Email',
    aliases: ['email', 'e-mail', 'mail', 'email address', 'work email'],
  },
  {
    key: 'phone',
    label: 'Phone',
    aliases: ['phone', 'phone number', 'mobile', 'tel', 'telephone', 'direct'],
  },
  {
    key: 'website',
    label: 'Website',
    aliases: ['website', 'url', 'site', 'domain', 'homepage', 'web'],
  },
  {
    key: 'linkedinUrl',
    label: 'LinkedIn URL',
    aliases: ['linkedin', 'linkedin url', 'linkedin profile', 'li url'],
  },
  {
    key: 'summary',
    label: 'Opportunity / Need',
    aliases: [
      'summary',
      'notes',
      'note',
      'description',
      'need',
      'opportunity',
      'opportunity need',
      'context',
      'about',
      'details',
      'comment',
      'comments',
      'bio',
    ],
  },
  {
    key: 'approach',
    label: 'How to Approach',
    aliases: [
      'approach',
      'how to approach',
      'outreach strategy',
      'strategy',
      'angle',
      'playbook',
    ],
  },
  {
    key: 'stage',
    label: 'Stage',
    aliases: [
      'stage',
      'status',
      'pipeline stage',
      'state',
      'phase',
      'deal stage',
    ],
  },
  {
    key: 'score',
    label: 'Score (0–100)',
    aliases: [
      'score',
      'hot',
      'lead score',
      'rating',
      'priority',
      'fit',
      'heat',
    ],
  },
  {
    key: 'category',
    label: 'Category / Tier',
    aliases: [
      'category',
      'tier',
      'segment',
      'type',
      'tag',
      'tags',
      'industry',
      'sector',
    ],
  },
  {
    key: 'nextStep',
    label: 'Next Step',
    aliases: [
      'next',
      'next step',
      'next action',
      'follow up',
      'followup',
      'action',
      'todo',
    ],
  },
  {
    key: 'date',
    label: 'Date',
    aliases: [
      'date',
      'created',
      'created at',
      'added',
      'updated',
      'updated at',
      'timestamp',
    ],
  },
]

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((line) => line.trim().length > 0) ?? ''
  const candidates = [',', ';', '\t']
  let bestDelimiter = ','
  let bestCount = -1

  for (const delimiter of candidates) {
    let count = 0
    let inQuotes = false
    for (let i = 0; i < firstLine.length; i++) {
      const ch = firstLine[i]
      if (ch === '"') {
        inQuotes = !inQuotes
      } else if (ch === delimiter && !inQuotes) {
        count++
      }
    }
    if (count > bestCount) {
      bestCount = count
      bestDelimiter = delimiter
    }
  }
  return bestDelimiter
}

export function parseCsvText(rawText: string, fileName: string): ParsedCsvData {
  const cleaned = rawText.replace(/^\uFEFF/, '')
  const delimiter = detectDelimiter(cleaned)
  const matrix: string[][] = []

  let currentRow: string[] = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]
    const next = cleaned[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentField += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === delimiter) {
        currentRow.push(currentField.trim())
        currentField = ''
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim())
        matrix.push(currentRow)
        currentRow = []
        currentField = ''
        i++
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim())
        matrix.push(currentRow)
        currentRow = []
        currentField = ''
      } else {
        currentField += ch
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim())
    matrix.push(currentRow)
  }

  const nonEmptyRows = matrix.filter((row) =>
    row.some((cell) => cell.trim().length > 0)
  )

  if (nonEmptyRows.length === 0) {
    return { fileName, headers: [], rows: [], delimiter }
  }

  const rawHeaders = nonEmptyRows[0]
  const seenHeaders = new Map<string, number>()
  const headers = rawHeaders.map((header, index) => {
    const base = header.trim() || `Column ${index + 1}`
    const count = seenHeaders.get(base) ?? 0
    seenHeaders.set(base, count + 1)
    return count === 0 ? base : `${base} (${count + 1})`
  })

  const rows: Record<string, string>[] = []
  for (let r = 1; r < nonEmptyRows.length; r++) {
    const cells = nonEmptyRows[r]
    const rowObj: Record<string, string> = {}
    headers.forEach((header, idx) => {
      rowObj[header] = (cells[idx] ?? '').trim()
    })
    rows.push(rowObj)
  }

  return { fileName, headers, rows, delimiter }
}

export function suggestColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    company: '',
    contact: '',
    role: '',
    location: '',
    email: '',
    phone: '',
    website: '',
    linkedinUrl: '',
    summary: '',
    approach: '',
    stage: '',
    score: '',
    category: '',
    nextStep: '',
    date: '',
  }

  const usedHeaders = new Set<string>()
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    norm: normalizeHeader(h),
  }))

  // Pass 1: exact alias matches
  for (const field of FIELD_DEFINITIONS) {
    const match = normalizedHeaders.find(
      (h) => !usedHeaders.has(h.raw) && field.aliases.includes(h.norm)
    )
    if (match) {
      mapping[field.key] = match.raw
      usedHeaders.add(match.raw)
    }
  }

  // Pass 2: partial/contains alias matches for unmapped fields
  for (const field of FIELD_DEFINITIONS) {
    if (mapping[field.key]) continue
    const match = normalizedHeaders.find(
      (h) =>
        !usedHeaders.has(h.raw) &&
        field.aliases.some(
          (alias) =>
            h.norm.includes(alias) ||
            (h.norm.length >= 3 && alias.includes(h.norm))
        )
    )
    if (match) {
      mapping[field.key] = match.raw
      usedHeaders.add(match.raw)
    }
  }

  return mapping
}

export function normalizeStage(raw: string): LeadStage {
  const value = raw.trim().toLowerCase()
  if (!value) return 'New'
  if (value.includes('won') || value === 'closed won') return 'Won'
  if (value.includes('lost') || value === 'closed lost' || value === 'dead')
    return 'Lost'
  if (value.includes('proposal') || value.includes('negotiation') || value.includes('quote'))
    return 'Proposal'
  if (value.includes('meeting') || value.includes('demo') || value.includes('call') || value.includes('scheduled'))
    return 'Meeting'
  if (value.includes('replied') || value.includes('responded') || value.includes('qualified'))
    return 'Replied'
  if (value.includes('contact') || value.includes('outreach') || value.includes('sent') || value.includes('talks'))
    return 'Contacted'
  return 'New'
}

export function parseScore(raw: string): number | null {
  if (!raw.trim()) return null
  const match = raw.match(/\d+(\.\d+)?/)
  if (!match) return null
  const num = Math.round(Number(match[0]))
  if (Number.isNaN(num)) return null
  return Math.max(0, Math.min(100, num))
}

function createLeadId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `lead_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function buildLeadsFromRows(
  parsed: ParsedCsvData,
  mapping: ColumnMapping
): Lead[] {
  const today = new Date().toISOString().slice(0, 10)
  const mappedHeaders = new Set(Object.values(mapping).filter(Boolean))

  const leads: Lead[] = []

  for (const row of parsed.rows) {
    const get = (key: LeadFieldKey) => {
      const header = mapping[key]
      return header ? (row[header] ?? '').trim() : ''
    }

    const extraFields: Record<string, string> = {}
    for (const header of parsed.headers) {
      if (!mappedHeaders.has(header)) {
        const val = (row[header] ?? '').trim()
        if (val) {
          extraFields[header] = val
        }
      }
    }

    let company = get('company')
    const contact = get('contact')
    const email = get('email')

    if (!company && !contact && !email) {
      const firstValue = Object.values(row).find((v) => v.trim().length > 0)
      if (!firstValue) continue
      company = firstValue
    }

    leads.push({
      id: createLeadId(),
      company: company || contact || email || 'Untitled Lead',
      contact,
      role: get('role'),
      location: get('location'),
      email,
      phone: get('phone'),
      website: get('website'),
      linkedinUrl: get('linkedinUrl'),
      summary: get('summary'),
      approach: get('approach'),
      stage: normalizeStage(get('stage')),
      score: parseScore(get('score')),
      category: get('category'),
      nextStep: get('nextStep'),
      date: get('date') || today,
      sourceFile: parsed.fileName,
      extraFields,
    })
  }

  return leads
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function collectExtraHeaders(leads: Lead[]): string[] {
  const extraSet = new Set<string>()
  for (const lead of leads) {
    for (const key of Object.keys(lead.extraFields)) {
      extraSet.add(key)
    }
  }
  return Array.from(extraSet)
}

const BASE_EXPORT_HEADERS = [
  'Company',
  'Contact',
  'Role',
  'Location',
  'Email',
  'Phone',
  'Website',
  'LinkedIn',
  'Summary',
  'Approach',
  'Stage',
  'Score',
  'Category',
  'Next',
  'Date',
]

function leadToBaseValues(lead: Lead): string[] {
  return [
    lead.company,
    lead.contact,
    lead.role,
    lead.location,
    lead.email,
    lead.phone ?? '',
    lead.website ?? '',
    lead.linkedinUrl ?? '',
    lead.summary,
    lead.approach ?? '',
    lead.stage,
    lead.score !== null ? String(lead.score) : '',
    lead.category,
    lead.nextStep,
    lead.date,
  ]
}

export function serializeLeadsToCsv(leads: Lead[]): string {
  const extraHeaders = collectExtraHeaders(leads)
  const allHeaders = [...BASE_EXPORT_HEADERS, ...extraHeaders]

  const lines = [allHeaders.map(escapeCsvCell).join(',')]

  for (const lead of leads) {
    const baseValues = leadToBaseValues(lead)
    const extraValues = extraHeaders.map((key) => lead.extraFields[key] ?? '')
    lines.push([...baseValues, ...extraValues].map(escapeCsvCell).join(','))
  }

  return lines.join('\r\n')
}

export function serializeLeadsToTsv(leads: Lead[]): string {
  const extraHeaders = collectExtraHeaders(leads)
  const allHeaders = [...BASE_EXPORT_HEADERS, ...extraHeaders]

  const sanitizeTsv = (value: string) =>
    value.replace(/\t/g, ' ').replace(/\r?\n/g, ' ')

  const lines = [allHeaders.map(sanitizeTsv).join('\t')]

  for (const lead of leads) {
    const baseValues = leadToBaseValues(lead)
    const extraValues = extraHeaders.map((key) => lead.extraFields[key] ?? '')
    lines.push([...baseValues, ...extraValues].map(sanitizeTsv).join('\t'))
  }

  return lines.join('\n')
}

export const EMPTY_CSV_TEMPLATE = `${BASE_EXPORT_HEADERS.join(',')}\r\n`
