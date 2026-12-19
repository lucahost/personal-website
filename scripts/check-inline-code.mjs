/**
 * Guard the built site against inline code the Content-Security-Policy blocks.
 *
 * The policy (deploy/web/nginx.conf) admits scripts from 'self' (and a per-response nonce, which
 * is Cloudflare's alone), styles from 'self', fonts from listed origins and no 'unsafe-inline'.
 * A static page can't know the nonce, so anything inline in it would be blocked in the browser:
 *
 *   - <script> without src (a JSON-LD data block, type="application/ld+json", is data: allowed)
 *   - <style> elements and style="" attributes
 *   - event-handler attributes (onclick="…") and javascript: URLs
 *   - fonts inlined into the CSS as data: URIs (font-src has no data:)
 *
 * This fails CI when the build emits any of them.
 *
 *   node scripts/check-inline-code.mjs dist-site
 */

import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const dir = path.resolve(process.argv[2] ?? 'dist-site')

function filesIn(root, ext) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(ext))
    .map(entry => path.join(entry.parentPath, entry.name))
}

/** 1-based line of an offset, for the report */
function lineOf(text, offset) {
  return text.slice(0, offset).split('\n').length
}

const problems = []
function report(file, text, offset, what) {
  problems.push(`${path.relative(process.cwd(), file)}:${lineOf(text, offset)}  ${what}`)
}

const htmlFiles = filesIn(dir, '.html')
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8')

  // Every start tag, with its attributes (data blocks' and scripts' contents aren't tags)
  for (const tag of html.matchAll(/<([a-z][\w-]*)(\s[^>]*)?>/gi)) {
    const name = tag[1].toLowerCase()
    const attrs = tag[2] ?? ''

    if (name === 'script') {
      const hasSrc = /\ssrc\s*=/i.test(attrs)
      const isData = /\stype\s*=\s*["']?application\/ld\+json["']?/i.test(attrs)
      if (!hasSrc && !isData)
        report(file, html, tag.index, 'inline <script> (no src)')
    }
    if (name === 'style')
      report(file, html, tag.index, '<style> element')
    if (/\sstyle\s*=/i.test(attrs))
      report(file, html, tag.index, `style="" attribute on <${name}>`)
    const handler = attrs.match(/\s(on[a-z]+)\s*=/i)
    if (handler)
      report(file, html, tag.index, `${handler[1]}="" event handler on <${name}>`)
    if (/\s(?:href|src|action)\s*=\s*(?:["']\s*)?javascript:/i.test(attrs))
      report(file, html, tag.index, `javascript: URL on <${name}>`)
  }
}

for (const file of filesIn(dir, '.css')) {
  const css = readFileSync(file, 'utf8')
  for (const match of css.matchAll(/url\(\s*["']?data:(?:font\/|application\/(?:x-)?font)/gi))
    report(file, css, match.index, 'font inlined as a data: URI')
}

if (htmlFiles.length === 0) {
  console.error(`✖ No HTML files in ${dir}. Build the site first (npm run site:build).`)
  process.exit(1)
}

if (problems.length > 0) {
  console.error('✖ The built site has inline code that the Content-Security-Policy blocks:\n')
  for (const problem of problems)
    console.error(`    ${problem}`)
  console.error('\n  Move it into a bundled file (a <script> or stylesheet import that Astro emits'
    + '\n  as an external file); see the CSP notes in astro.config.mjs.')
  process.exit(1)
}

console.log(`✓ No inline code in ${htmlFiles.length} HTML file(s) under ${path.relative(process.cwd(), dir) || '.'}.`)
