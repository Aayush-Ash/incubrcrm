import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface FaqItem {
  id: string
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'csv-only',
    question: 'How do leads enter the Lead Desk pipeline?',
    answer:
      'Leads enter strictly through .csv files you upload or drag into the CSV Ingestion panel. There are no preloaded demo leads, hidden scrapers, or manual form shortcuts—your pipeline always mirrors your source CSV.',
  },
  {
    id: 'privacy-local',
    question: 'Where is my CSV lead data stored?',
    answer:
      'Everything is parsed locally in your browser and saved to your browser’s localStorage. Your CSV rows, contact emails, and pipeline notes are never uploaded to an external CRM database.',
  },
  {
    id: 'column-mapping',
    question: 'Do I need specific CSV column names?',
    answer:
      'No. Lead Desk auto-detects common headers such as Company, Contact, Role, Location, Email, Summary, Stage, Score, Category, Next, and Date. You can adjust any column mapping before importing, and any extra CSV columns are preserved on each lead.',
  },
  {
    id: 'hot-scoring',
    question: 'How does the Hot lead indicator work?',
    answer:
      'Any imported lead with a numeric Score of 70 or higher is automatically flagged as Hot, counted in the HOT telemetry metric, and highlighted with the Living Gradient accent rail.',
  },
  {
    id: 'export-sheets',
    question: 'Can I export updated stages back to Google Sheets or Excel?',
    answer:
      'Yes. Click "Copy for Sheets" to copy the currently filtered leads as tab-separated values straight to your clipboard, or "Download CSV" to export a standards-compliant .csv file with your updated stages, next steps, and extra columns.',
  },
]

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id)

  return (
    <section id="faq" className="faq-section" aria-labelledby="faq-heading">
      <div className="faq-intro">
        <div className="section-kicker">Reference · Answers</div>
        <h2 id="faq-heading" className="faq-heading">
          Frequently asked <em className="living-gradient-text">questions</em>
        </h2>
        <p className="faq-lead">
          Everything you need to know about CSV formatting, local privacy, and
          exporting your pipeline.
        </p>
      </div>

      <div className="faq-list">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id
          const panelId = `faq-panel-${item.id}`
          const buttonId = `faq-btn-${item.id}`

          return (
            <div key={item.id} className="faq-item">
              <button
                id={buttonId}
                type="button"
                className="faq-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
              >
                <span className="faq-question">{item.question}</span>
                <ChevronDown
                  size={17}
                  aria-hidden="true"
                  className={`faq-chevron ${isOpen ? 'faq-chevron--open' : ''}`}
                />
              </button>

              {isOpen && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="faq-answer"
                >
                  {item.answer}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
