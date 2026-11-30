export type LeadStage =
  | 'New'
  | 'Contacted'
  | 'Replied'
  | 'Meeting'
  | 'Proposal'
  | 'Won'
  | 'Lost'

export const STAGES: LeadStage[] = [
  'New',
  'Contacted',
  'Replied',
  'Meeting',
  'Proposal',
  'Won',
  'Lost',
]

export const IN_TALKS_STAGES: LeadStage[] = [
  'Contacted',
  'Replied',
  'Meeting',
  'Proposal',
]

export const NEXT_STAGE: Partial<Record<LeadStage, LeadStage>> = {
  New: 'Contacted',
  Contacted: 'Replied',
  Replied: 'Meeting',
  Meeting: 'Proposal',
  Proposal: 'Won',
}

export const HOT_SCORE_THRESHOLD = 70

export interface Lead {
  id: string
  company: string
  contact: string
  role: string
  location: string
  email: string
  summary: string
  stage: LeadStage
  score: number | null
  category: string
  nextStep: string
  date: string
  sourceFile: string
  extraFields: Record<string, string>
}

export type LeadFieldKey =
  | 'company'
  | 'contact'
  | 'role'
  | 'location'
  | 'email'
  | 'summary'
  | 'stage'
  | 'score'
  | 'category'
  | 'nextStep'
  | 'date'

export type ColumnMapping = Record<LeadFieldKey, string>

export interface ParsedCsvData {
  fileName: string
  headers: string[]
  rows: Record<string, string>[]
  delimiter: string
}

export type SortOption = 'score-desc' | 'date-desc' | 'company-asc'
