export interface PageSeo {
  title: string
  description: string
  canonicalPath: string
  robots?: string
}

export const ROUTE_SEO: Record<
  'home' | 'workspace' | 'auth' | 'privacy' | 'terms' | 'notFound',
  PageSeo
> = {
  home: {
    title: 'Lead Desk — Editorial CSV Pipeline',
    description:
      'Lead Desk is a calm, high-contrast CRM built strictly around your CSV exports. Explore the editorial experience and open the workspace when ready.',
    canonicalPath: '/',
    robots: 'index, follow',
  },
  workspace: {
    title: 'Workspace — Lead Desk CSV Pipeline',
    description:
      'Import a CSV file, map columns, score intent, advance pipeline stages, and export cleanly to Google Sheets or CSV.',
    canonicalPath: '/workspace',
    robots: 'index, follow',
  },
  auth: {
    title: 'Sign In — Lead Desk',
    description:
      'Sign in or create a local Lead Desk account to unlock your protected CSV workspace.',
    canonicalPath: '/auth',
    robots: 'noindex, follow',
  },
  privacy: {
    title: 'Privacy Policy — Lead Desk',
    description:
      'Learn how Lead Desk processes your CSV files locally in your browser and manages optional consent-based analytics.',
    canonicalPath: '/privacy',
    robots: 'index, follow',
  },
  terms: {
    title: 'Terms of Service — Lead Desk',
    description:
      'Terms of Service governing the use of Lead Desk, local CSV workspace storage, and data responsibility.',
    canonicalPath: '/terms',
    robots: 'index, follow',
  },
  notFound: {
    title: '404 — Page Not Found | Lead Desk',
    description: 'The requested Lead Desk page could not be found.',
    canonicalPath: '/404',
    robots: 'noindex, follow',
  },
}

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector(selector)
  if (el) {
    el.setAttribute('content', content)
  }
}

export function applyRouteSeo(seo: PageSeo) {
  document.title = seo.title
  setMetaContent('meta[name="description"]', seo.description)
  setMetaContent('meta[name="robots"]', seo.robots ?? 'index, follow')
  setMetaContent('meta[property="og:title"]', seo.title)
  setMetaContent('meta[property="og:description"]', seo.description)
  setMetaContent('meta[name="twitter:title"]', seo.title)
  setMetaContent('meta[name="twitter:description"]', seo.description)

  const origin =
    typeof window !== 'undefined' && window.location.origin !== 'null'
      ? window.location.origin
      : ''
  const canonicalUrl = `${origin}${seo.canonicalPath}`

  setMetaContent('meta[property="og:url"]', canonicalUrl)

  let canonicalLink = document.querySelector('link[rel="canonical"]')
  if (!canonicalLink) {
    canonicalLink = document.createElement('link')
    canonicalLink.setAttribute('rel', 'canonical')
    document.head.appendChild(canonicalLink)
  }
  canonicalLink.setAttribute('href', canonicalUrl)
}
