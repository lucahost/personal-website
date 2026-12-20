/**
 * Guard against silent CV-artifact drift.
 *
 * public/static/media/luca-hostettler-cv.pdf and public/og-image-v2.png are
 * rendered by `npm run cv:render` (headless Chrome in a container) from
 * scripts/cv-print.html and scripts/og-image.html, whose content must mirror
 * src/constants/cv.ts (the source of truth). The stamp covers everything the
 * two files are rendered from:
 *
 * - the content: cv.ts, the two templates, and home.ts (the card repeats the
 *   home page's lead);
 * - the card's avatar, src/common/img/luca.png;
 * - the fonts: the two @fontsource packages as package-lock.json pins them
 *   (CI runs this check before npm ci, so it reads the lock file);
 * - the render setup: the pinned image and the Chrome commands, in
 *   scripts/cv-render-setup.mjs.
 *
 * This script fails CI when any of them changes without the stamp being
 * refreshed — i.e. without the artifacts having been re-rendered. See
 * "CV artifacts" in README.md.
 *
 *   node scripts/check-cv-artifacts.mjs            # verify (run in CI)
 *   node scripts/check-cv-artifacts.mjs --update   # refresh stamp after re-rendering
 */

import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const FILES = [
  'src/constants/cv.ts',
  'scripts/cv-print.html',
  'scripts/og-image.html',
  'src/constants/home.ts',
  'src/common/img/luca.png',
  'scripts/cv-render-setup.mjs',
]
/** The self-hosted fonts both templates load */
const FONT_PACKAGES = ['@fontsource/ibm-plex-sans', '@fontsource/ibm-plex-mono']
const STAMP = 'scripts/cv-artifacts.stamp.json'

/** A file's hash; text with normalized line endings so CRLF (local) and LF (CI) checkouts agree. */
function hashFile(relPath) {
  const bytes = readFileSync(path.join(root, relPath))
  const data = relPath.endsWith('.png')
    ? bytes
    : bytes.toString('utf8').replaceAll('\r\n', '\n')
  return createHash('sha256').update(data).digest('hex')
}

/** A font package as the lock file pins it: its version and its integrity hash */
function lockedPackage(lock, name) {
  const entry = lock.packages?.[`node_modules/${name}`]
  if (!entry?.version || !entry.integrity) {
    console.error(`✖ ${name} is not in package-lock.json, so the CV artifacts' fonts can't be stamped.`)
    process.exit(1)
  }
  return `${entry.version} ${entry.integrity}`
}

const lock = JSON.parse(readFileSync(path.join(root, 'package-lock.json'), 'utf8'))
const current = Object.fromEntries([
  ...FILES.map(f => [
    f,
    hashFile(f),
  ]),
  ...FONT_PACKAGES.map(name => [
    name,
    lockedPackage(lock, name),
  ]),
])
const SOURCES = Object.keys(current)

if (process.argv.includes('--update')) {
  writeFileSync(path.join(root, STAMP), `${JSON.stringify(current, null, 2)}\n`)
  console.log(`Updated ${STAMP} — commit it together with the re-rendered artifacts.`)
  process.exit(0)
}

let recorded = {}
try {
  recorded = JSON.parse(readFileSync(path.join(root, STAMP), 'utf8'))
}
catch {
  // Missing or unparsable stamp ⇒ every input counts as stale below.
}

const stale = SOURCES.filter(f => recorded[f] !== current[f])

if (stale.length > 0) {
  console.error('✖ CV artifacts are stale. These inputs changed since the last re-render:\n')
  for (const f of stale)
    console.error(`    ${f}`)
  console.error(
    '\n  The CV PDF and the social card are rendered from these.'
    + '\n  Re-render them, then refresh the stamp:'
    + '\n\n    npm run cv:render'
    + '\n    npm run cv:stamp'
    + '\n\n  and commit the artifacts together with the updated stamp.',
  )
  process.exit(1)
}

console.log('✓ CV artifacts are up to date with what they are rendered from.')
