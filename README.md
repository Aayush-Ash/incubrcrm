# incubrcrm

**Lead Desk — Editorial CSV Pipeline**

A high-contrast, local-first CRM workspace where leads enter strictly via `.csv` uploads.

## Features

- **CSV-Only Ingestion:** Drag-and-drop or browse `.csv` files with automatic delimiter detection, RFC-4180 parsing, auto-mapped columns, manual column mapping, and `Replace` / `Append` modes.
- **Pipeline Management:** Live KPI counters (`Leads`, `Hot`, `In Talks`, `Won`), stage filter tabs (`All` through `Lost`), instant search, sorting, inline editable `Next` steps, and `localStorage` persistence.
- **Export:** `Copy for Sheets` (TSV) and `Download CSV` preserving extra CSV columns.
- **Launch-Ready for Vercel:** Includes `vercel.json` SPA rewrites & caching headers, `/privacy`, `/terms`, custom `404`, FAQ accordion, `robots.txt`, `sitemap.xml`, Open Graph / Twitter metadata, canonical URLs, and consent-gated Vercel Analytics.

## Local Development

```bash
npm install
npm run dev
```

## Test & Build

```bash
npm test
npm run build
```
