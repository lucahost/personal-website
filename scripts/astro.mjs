/**
 * The Astro CLI with its anonymous telemetry off: `node scripts/astro.mjs build` is `astro build`.
 *
 * The scripts in package.json run Astro through this. `ASTRO_TELEMETRY_DISABLED=1 astro …`
 * would work only in a POSIX shell; npm runs scripts in cmd.exe on Windows. Astro reads the
 * variable from process.env when it would send, so setting it here, before loading Astro's own
 * entry point in this same process, is enough. CI and the Dockerfile set it as well.
 *
 * It also decides whether the posts marked `draft: true` are built (site/lib/drafts.ts reads
 * WRITING_DRAFTS): in `astro dev`, and in a build or preview given `--drafts` (npm run
 * build:drafts, for the checks and to preview a draft). Every other run clears the variable, so
 * a value left in the shell can't put a draft into a production build (npm run build, the
 * Dockerfile).
 */

import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

process.env.ASTRO_TELEMETRY_DISABLED = '1'

const draftsFlag = process.argv.indexOf('--drafts')
if (draftsFlag !== -1)
  process.argv.splice(draftsFlag, 1)
process.env.WRITING_DRAFTS = draftsFlag !== -1 || process.argv[2] === 'dev'
  ? '1'
  : ''

const require = createRequire(import.meta.url)
const astro = path.join(path.dirname(require.resolve('astro/package.json')), 'bin', 'astro.mjs')
await import(pathToFileURL(astro).href)
