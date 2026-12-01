import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../App'
import {
  buildLeadsFromRows,
  parseCsvText,
  serializeLeadsToCsv,
  serializeLeadsToTsv,
  suggestColumnMapping,
} from '../utils/csv'

describe('CSV Parser & Serializer', () => {
  it('parses RFC-4180 CSV with quoted commas, escaped quotes, and extra columns', () => {
    const csv = [
      'Company,Contact,Role,Location,Email,Summary,Stage,Score,Category,Next,Date,CustomCol',
      '"Acme, Inc.",Jane Doe,VP Growth,Austin TX,jane@acme.io,"Needs ""fast"" rollout",Contacted,88,Enterprise,Send deck,2026-11-30,Alpha',
      'Beta Labs,Sam Lee,Founder,NYC,sam@beta.co,Exploring options,New,55,SMB,Follow up,2026-11-29,',
    ].join('\n')

    const parsed = parseCsvText(csv, 'test.csv')
    const mapping = suggestColumnMapping(parsed.headers)
    const leads = buildLeadsFromRows(parsed, mapping)

    expect(leads).toHaveLength(2)
    expect(leads[0].company).toBe('Acme, Inc.')
    expect(leads[0].summary).toBe('Needs "fast" rollout')
    expect(leads[0].extraFields.CustomCol).toBe('Alpha')
    expect(leads[1].score).toBe(55)

    expect(serializeLeadsToCsv(leads)).toContain('"Acme, Inc."')
    expect(serializeLeadsToTsv(leads)).toContain('Acme, Inc.\tJane Doe')
  })
})

describe('Editorial Home, Workspace CRM, Routing, Consent & Theme Toggle', () => {
  it('renders pure editorial landing page on / with no CRM workspace on home', () => {
    render(<App />)

    expect(screen.getByText(/Curated/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Open Workspace/i })).toBeInTheDocument()
    expect(screen.queryByText(/Awaiting your first/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Search leads')).not.toBeInTheDocument()
  })

  it('navigates to /workspace and imports leads strictly via CSV upload form', async () => {
    render(<App />)

    fireEvent.click(screen.getByRole('link', { name: /Open Workspace/i }))

    expect(await screen.findByText(/No CSV loaded/i)).toBeInTheDocument()
    expect(await screen.findByText(/Awaiting your first/i)).toBeInTheDocument()

    const csvContent = [
      'Company,Contact,Role,Location,Email,Summary,Stage,Score,Category,Next,Date',
      'Vespera Atelier,Elena Vance,Creative Director,Milan,elena@vespera.it,Editorial rollout,New,92,Tier A,Send intro,2026-11-30',
      'Nocturne Systems,Marcus Chen,VP Eng,SF,marcus@nocturne.dev,Q1 evaluation,Contacted,65,Enterprise,Book demo,2026-11-28',
    ].join('\n')

    const file = new File([csvContent], 'leads.csv', { type: 'text/csv' })
    Object.defineProperty(file, 'text', {
      value: async () => csvContent,
    })

    const fileInput = document.getElementById('csv-file-input') as HTMLInputElement
    fireEvent.change(fileInput, { target: { files: [file] } })

    const importBtn = await screen.findByRole('button', {
      name: /Import 2 leads/i,
    })
    fireEvent.click(importBtn)

    expect(await screen.findByText('Vespera Atelier')).toBeInTheDocument()
    expect(screen.getByText('Nocturne Systems')).toBeInTheDocument()
    expect(screen.getByText(/2 leads · leads\.csv/i)).toBeInTheDocument()

    // Test search input form
    const searchInput = screen.getByLabelText('Search leads')
    fireEvent.change(searchInput, { target: { value: 'Vespera' } })
    expect(screen.getByText('Vespera Atelier')).toBeInTheDocument()
    expect(screen.queryByText('Nocturne Systems')).not.toBeInTheDocument()

    fireEvent.change(searchInput, { target: { value: '' } })
    expect(screen.getByText('Nocturne Systems')).toBeInTheDocument()

    // Test stage progression control
    const moveBtn = screen.getByRole('button', { name: /Move to Contacted/i })
    fireEvent.click(moveBtn)

    // Test inline Next step edit form
    fireEvent.click(screen.getByRole('button', { name: /Send intro/i }))
    const nextInput = screen.getByPlaceholderText('Define next action...')
    fireEvent.change(nextInput, { target: { value: 'Schedule founder call' } })
    fireEvent.submit(nextInput.closest('form')!)
    expect(screen.getByText('Schedule founder call')).toBeInTheDocument()
  })

  it('manages cookie consent banner and FAQ accordion', () => {
    render(<App />)

    expect(
      screen.getByRole('dialog', { name: /Cookie and analytics preferences/i })
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Essential only/i }))
    expect(
      screen.queryByRole('dialog', { name: /Cookie and analytics preferences/i })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Cookie preferences/i }))
    expect(
      screen.getByRole('dialog', { name: /Cookie and analytics preferences/i })
    ).toBeInTheDocument()

    const faqBtn = screen.getByRole('button', {
      name: /Where is my CSV lead data stored/i,
    })
    expect(faqBtn).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(faqBtn)
    expect(faqBtn).toHaveAttribute('aria-expanded', 'true')
  })

  it('routes cleanly to Privacy Policy, Terms of Service, and Custom 404 with dynamic titles and canonical URLs', async () => {
    render(<App />)

    fireEvent.click(screen.getByRole('link', { name: 'Privacy Policy' }))
    await waitFor(() => {
      expect(document.title).toBe('Privacy Policy — Lead Desk')
    })
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href')
    ).toContain('/privacy')

    fireEvent.click(screen.getByRole('link', { name: 'Terms of Service' }))
    await waitFor(() => {
      expect(document.title).toBe('Terms of Service — Lead Desk')
    })

    // Navigate to unknown route -> Custom 404
    window.history.pushState({}, '', '/nonexistent-route')
    fireEvent(window, new PopStateEvent('popstate'))
    await waitFor(() => {
      expect(document.title).toBe('404 — Page Not Found | Lead Desk')
    })
    expect(await screen.findByText('404')).toBeInTheDocument()
  })

  it('toggles between dark and light mode with pull-up switch and persists theme', async () => {
    render(<App />)

    const toggle = screen.getByRole('switch', {
      name: /Switch to light mode/i,
    })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')

    fireEvent.click(toggle)

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    })
    expect(
      screen.getByRole('switch', { name: /Switch to dark mode/i })
    ).toHaveAttribute('aria-checked', 'true')
    expect(localStorage.getItem('lead-desk-theme-v1')).toBe('light')
  })
})
