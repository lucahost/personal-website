/**
 * How the new site writes the periods it reads from the data.
 * @module site/lib/format
 */

/**
 * A period as the rows show it: "2021-2022" → "2021 to 2022", "Jun 2025 — Present" →
 * "Jun 2025 to now". Anything that isn't a range of two parts ("2026", "8 years") stays as it is.
 */
export function formatPeriod(period: string): string {
  const parts = period.split(/\s*[-–—]\s*/)
  if (parts.length !== 2)
    return period
  const [from, to] = parts
  const end = to.toLowerCase() === 'present'
    ? 'now'
    : to
  return `${from} to ${end}`
}
