/**
 * Render the CV PDF and the social card from their templates, in a container.
 *
 *   npm run cv:render     # then: npm run cv:stamp, and commit the two files with the stamp
 *
 * Needs Docker and the repo's node_modules (both templates load the self-hosted IBM Plex
 * files from @fontsource, so the container runs without network). The image and the Chrome
 * commands are in scripts/cv-render-setup.mjs. The container runs as a non-root user with no
 * capabilities, 1 GB of memory, at most 512 processes and a 256 MB /dev/shm for Chrome; the
 * repo is mounted read-only and a temporary directory is its only writable mount.
 *
 * On a host that runs heavy jobs one at a time through a lock, such as the VPS with its `heavy`
 * wrapper, run it as `heavy npm run cv:render`. The script doesn't call `heavy` itself, since
 * other machines don't have it.
 */

import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { IMAGE, RENDER } from './cv-render-setup.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const PDF = 'public/static/media/luca-hostettler-cv.pdf'
const CARD = 'public/og-image-v2.png'

function fail(message) {
  console.error(`✖ ${message}`)
  process.exit(1)
}

/** Chrome's PDFs keep the page tree uncompressed: `/Type /Pages … /Count n`. */
function pdfPageCount(file) {
  const match = readFileSync(file, 'latin1').match(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/)
  return match
    ? Number(match[1])
    : Number.NaN
}

/**
 * A bind mount for --mount, which Docker reads as CSV: the source is quoted (a quote doubled),
 * so a path with a comma or a space stays one field.
 */
function bindMount(source, target, extra = '') {
  return `--mount=type=bind,"source=${source.replaceAll('"', '""')}",target=${target}${extra}`
}

/** A PNG's width and height sit in its IHDR chunk, at bytes 16 to 23. */
function pngSize(file) {
  const bytes = readFileSync(file)
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  }
}

if (!existsSync(path.join(root, 'node_modules/@fontsource/ibm-plex-sans')))
  fail('node_modules/@fontsource is missing: run npm ci first (the templates load the fonts from there).')

const out = mkdtempSync(path.join(os.tmpdir(), 'cv-render-'))
// On Linux and macOS the files then belong to whoever runs the script; Docker Desktop on
// Windows maps ownership itself, so the image's own non-root user is enough there.
const user = process.getuid
  ? `${process.getuid()}:${process.getgid()}`
  : 'pwuser'

const docker = spawnSync('docker', [
  'run',
  '--rm',
  '--network=none',
  `--user=${user}`,
  '--memory=1g',
  '--pids-limit=512',
  '--shm-size=256m',
  '--cap-drop=ALL',
  '--security-opt=no-new-privileges',
  '--read-only',
  '--tmpfs=/tmp',
  '--env=HOME=/tmp',
  bindMount(root, '/repo', ',readonly'),
  bindMount(out, '/out'),
  IMAGE,
  'sh',
  '-c',
  RENDER,
], {
  stdio: ['ignore', 'inherit', 'inherit'],
})

if (docker.error)
  fail(`could not run docker: ${docker.error.message}`)
if (docker.status !== 0)
  fail(`the render failed (docker exited with ${docker.status}); its output is in ${out}`)

const pages = pdfPageCount(path.join(out, 'cv.pdf'))
if (pages !== 1)
  fail(`the CV has ${pages} pages instead of one; nothing was copied, the render is in ${out}`)
const card = pngSize(path.join(out, 'card.png'))
if (card.width !== 1200 || card.height !== 630)
  fail(`the card is ${card.width} × ${card.height} instead of 1200 × 630; the render is in ${out}`)

copyFileSync(path.join(out, 'cv.pdf'), path.join(root, PDF))
copyFileSync(path.join(out, 'card.png'), path.join(root, CARD))
rmSync(out, { recursive: true, force: true })

console.log(`✓ Rendered ${PDF} (one A4 page) and ${CARD} (1200 × 630).`)
console.log('  Next: npm run cv:stamp, then commit both files with scripts/cv-artifacts.stamp.json.')
