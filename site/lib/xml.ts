/**
 * Text for the XML the site writes itself (the feed, the sitemap).
 * @module site/lib/xml
 */

// What XML 1.0 has no place for, even escaped: the control characters but tab, LF and CR, and
// U+FFFE and U+FFFF. One in a title would make the whole feed invalid.
// eslint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\v\f\u000E-\u001F\uFFFE\uFFFF]/g

/** Text or an attribute value with the five XML special characters escaped, and what XML can't hold dropped */
export function escapeXml(text: string): string {
  return text
    .replace(NOT_XML, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&apos;')
}
