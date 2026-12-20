/**
 * Who the site is about, and the links every page shows. Metadata and structured data read it.
 * @module site/lib/site
 */

import { PROFILE } from '../../src/constants/cv'

export const SITE = {
  name: 'Luca Hostettler',
  url: 'https://hostettler.io',
  jobTitle: 'Engineering Manager',
  city: 'Zürich',
  /** The page colour (--egg), for the browser's UI */
  themeColor: '#f1f0ea',
  twitter: '@luca_host',
  /**
   * The social preview card (public/og-image-v2.png), rendered by `npm run cv:render` from
   * scripts/og-image.html, which mirrors cv.ts and the home page's lead. Its alt text names the
   * card's subject: the name and the role line. The old public/og-image.png stays for earlier shares.
   */
  ogImage: {
    path: '/og-image-v2.png',
    width: 1200,
    height: 630,
    alt: `${PROFILE.name} — ${PROFILE.role}`,
  },
} as const

/** A social preview image: an absolute URL (LinkedIn needs one), its size and what it shows */
export interface SocialImage {
  url: string
  width: number
  height: number
  alt: string
}

/** The site's card, every page's social preview unless a post brings its own */
export const SITE_CARD: SocialImage = {
  url: new URL(SITE.ogImage.path, SITE.url).href,
  width: SITE.ogImage.width,
  height: SITE.ogImage.height,
  alt: SITE.ogImage.alt,
}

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
