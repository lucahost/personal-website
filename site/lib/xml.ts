/**
 * Text for the XML the site writes itself (the feed, the sitemap).
 * @module site/lib/xml
 */

/** Text or an attribute value with the five XML special characters escaped */
export function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&apos;')
}
