/**
 * Who the site is about, and the links every page shows. Metadata and structured data read it.
 * @module site/lib/site
 */

export const SITE = {
  name: 'Luca Hostettler',
  url: 'https://hostettler.io',
  jobTitle: 'Engineering Manager',
  city: 'Zürich',
  /** The page colour (--egg), for the browser's UI */
  themeColor: '#f1f0ea',
  twitter: '@luca_host',
  /** The social preview card (public/og-image.png). Its alt text says what the image shows. */
  ogImage: {
    path: '/og-image.png',
    width: 1200,
    height: 630,
    alt: 'Luca Hostettler — Engineering Leader, Platforms & Frameworks',
  },
} as const

export const PROFILE_LINKS = {
  github: 'https://github.com/lucahost',
  linkedin: 'https://www.linkedin.com/in/lucahostettler/',
  /** Not shown on the site any more, still in the structured data */
  x: 'https://x.com/luca_host',
} as const

/** schema.org Person, the structured data of the home page */
export function personJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    'name': SITE.name,
    'jobTitle': SITE.jobTitle,
    'url': SITE.url,
    'address': { '@type': 'PostalAddress', 'addressLocality': SITE.city, 'addressCountry': 'CH' },
    'worksFor': { '@type': 'Organization', 'name': 'Digitec Galaxus AG' },
    'sameAs': [PROFILE_LINKS.github, PROFILE_LINKS.linkedin, PROFILE_LINKS.x],
  }
}
