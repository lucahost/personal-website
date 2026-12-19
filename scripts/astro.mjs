/**
 * The Astro CLI with its anonymous telemetry off: `node scripts/astro.mjs build` is `astro build`.
 *
 * The site:* scripts in package.json run Astro through this. `ASTRO_TELEMETRY_DISABLED=1 astro …`
 * would work only in a POSIX shell; npm runs scripts in cmd.exe on Windows. Astro reads the
 * variable from process.env when it would send, so setting it here, before loading Astro's own
 * entry point in this same process, is enough. CI and the Dockerfile set it as well.
 */

import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

process.env.ASTRO_TELEMETRY_DISABLED = '1'

const require = createRequire(import.meta.url)
const astro = path.join(path.dirname(require.resolve('astro/package.json')), 'bin', 'astro.mjs')
await import(pathToFileURL(astro).href)
