/**
 * Guard the built site against what the Content-Security-Policy would block in the browser.
 *
 * The policy (deploy/web/nginx.conf) admits scripts, styles and fonts from 'self' only (plus a
 * per-response nonce, which is Cloudflare's alone), and no 'unsafe-inline'. A static page can't know
 * the nonce, so anything inline in it would be blocked. This fails when the build emits any of:
 *
 *   HTML (parsed with parse5, the way a browser parses it, so odd markup can't hide a tag or an
 *   attribute from the check):
 *   - a <script> without src, in HTML or SVG (a JSON-LD data block, type="application/ld+json",
 *     is data and allowed), or a script from another origin
 *   - <style> elements and style="" attributes
 *   - event-handler attributes (onclick="…") and javascript: URLs (href, xlink:href, src, …)
 *   - a stylesheet, or a preloaded font, style or script, from another origin
 *   - srcdoc="" documents, <base> and a <meta> Content-Security-Policy (it would apply on top of
 *     the header and block Cloudflare's nonce scripts)
 *
 *   CSS (parsed with PostCSS):
 *   - fonts from another origin, or inlined as data: URIs
 *   - @import of another origin, and url()s of another origin (images may be data: URIs)
 *
 * It fails closed: on a missing directory, on no HTML file, and on CSS it can't parse.
 *
 *   node scripts/check-inline-code.mjs dist-site
 *
 * scripts/check-inline-code.test.mjs runs it over pages that must pass and pages that must fail;
 * `npm run site:guard` runs that first.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { parse as parseHtml } from 'parse5'
import postcss from 'postcss'

/** Any origin stands in for the site's own: only "the same as the page or not" matters */
const PAGE = new URL('https://site.invalid/dir/page.html')

/** Attributes whose value is a URL the browser may navigate to or load */
const URL_ATTRIBUTES = new Set([
  'href',
  'xlink:href',
  'src',
  'action',
  'formaction',
  'data',
  'poster',
  'background',
  'cite',
])

/** `<link rel=preload as=…>` destinations the policy governs as script, style or font */
const PRELOAD_AS = new Set(['script', 'style', 'font'])

/** The URL a browser would resolve, or undefined if it can't */
function resolve(value) {
  try {
    return new URL(value, PAGE)
  }
  catch {
    return undefined
  }
}

/** Whether a URL is the page's own origin (an unparseable one is not) */
function isSameOrigin(value) {
  return resolve(value)?.origin === PAGE.origin
}

/** An attribute's full name as written: `xlink:href` in SVG, plain `href` in HTML */
function attributeName(attr) {
  return (attr.prefix
    ? `${attr.prefix}:${attr.name}`
    : attr.name).toLowerCase()
}

/** Every element of a parsed document, including <template> contents */
function* elements(node) {
  for (const child of node.content?.childNodes ?? node.childNodes ?? []) {
    if (child.tagName)
      yield child
    yield* elements(child)
  }
}

/**
 * The problems in one HTML document, as { line, what }.
 * @param {string} html
 */
export function checkHtml(html) {
  const problems = []
  // scriptingEnabled: false parses <noscript> contents as markup, so they're checked too
  const document = parseHtml(html, { sourceCodeLocationInfo: true, scriptingEnabled: false })

  for (const element of elements(document)) {
    const name = element.tagName.toLowerCase()
    const attrs = new Map(element.attrs.map(attr => [
      attributeName(attr),
      attr.value,
    ]))
    const report = what => problems.push({ line: element.sourceCodeLocation?.startLine ?? 0, what })

    if (name === 'script') {
      // HTML scripts load from src, SVG scripts from href or xlink:href
      const src = attrs.get('src') ?? attrs.get('href') ?? attrs.get('xlink:href')
      const isData = attrs.get('type')?.trim().toLowerCase() === 'application/ld+json'
      if (src === undefined && !isData)
        report('inline <script> (no src)')
      else if (src !== undefined && !isSameOrigin(src))
        report(`<script> from another origin: ${src}`)
    }
    if (name === 'style')
      report('<style> element')
    if (name === 'base')
      report('<base> element (the policy has base-uri \'none\')')
    if (name === 'meta' && attrs.get('http-equiv')?.trim().toLowerCase() === 'content-security-policy')
      report('<meta> Content-Security-Policy (it would apply on top of the header)')
    if (name === 'link') {
      const rel = (attrs.get('rel') ?? '').toLowerCase().split(/\s+/)
      const href = attrs.get('href')
      const governed = rel.includes('stylesheet')
        || ((rel.includes('preload') || rel.includes('modulepreload')) && PRELOAD_AS.has(attrs.get('as')?.toLowerCase() ?? 'script'))
      if (governed && href !== undefined && !isSameOrigin(href))
        report(`<link rel="${attrs.get('rel')}"> from another origin: ${href}`)
    }

    for (const [attr, value] of attrs) {
      if (attr === 'style')
        report(`style="" attribute on <${name}>`)
      else if (attr.startsWith('on'))
        report(`${attr}="" event handler on <${name}>`)
      else if (attr === 'srcdoc')
        report(`srcdoc="" document on <${name}>`)
      else if (URL_ATTRIBUTES.has(attr) && resolve(value)?.protocol === 'javascript:')
        report(`javascript: URL in ${attr}="" on <${name}>`)
    }
  }
  return problems
}

/**
 * The url() values in a CSS value, unquoted. Strings are matched as a whole, so a "url(…)" inside
 * one (content: "…") isn't taken for a URL.
 */
function urlsIn(value) {
  const tokens = /url\((?:\s*(?:"([^"]*)"|'([^']*)'|([^)\s]+)))?\s*\)|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/gi
  return Array.from(value.matchAll(tokens))
    .filter(m => m[0].slice(0, 4).toLowerCase() === 'url(')
    .map(m => m[1] ?? m[2] ?? m[3] ?? '')
}

/**
 * The problems in one stylesheet, as { line, what }.
 * @param {string} css
 */
export function checkCss(css) {
  const problems = []
  let root
  try {
    root = postcss.parse(css)
  }
  catch (error) {
    return [
      { line: error.line ?? 0, what: `CSS the guard can't parse: ${error.reason ?? error.message}` },
    ]
  }

  root.walkAtRules('import', (rule) => {
    const target = urlsIn(rule.params)[0] ?? rule.params.match(/^\s*(?:"([^"]*)"|'([^']*)')/)?.slice(1).find(Boolean)
    if (target === undefined || !isSameOrigin(target))
      problems.push({ line: rule.source?.start?.line ?? 0, what: `@import from another origin: ${rule.params}` })
  })

  root.walkDecls((decl) => {
    const inFontFace = decl.parent?.type === 'atrule' && decl.parent.name.toLowerCase() === 'font-face'
    for (const url of urlsIn(decl.value)) {
      const line = decl.source?.start?.line ?? 0
      const resolved = resolve(url)
      if (inFontFace && resolved?.protocol === 'data:')
        problems.push({ line, what: 'font inlined as a data: URI (the policy has font-src \'self\')' })
      else if (inFontFace && !isSameOrigin(url))
        problems.push({ line, what: `font from another origin: ${url}` })
      else if (!inFontFace && resolved?.protocol !== 'data:' && !isSameOrigin(url))
        problems.push({ line, what: `url() of another origin in ${decl.prop}: ${url}` })
    }
  })
  return problems
}

function filesIn(root, ext) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(ext))
    .map(entry => path.join(entry.parentPath, entry.name))
}

/**
 * Check every .html and .css file under a directory.
 * @param {string} dir
 * @returns {{ htmlCount: number, problems: string[] }} problems as "file:line  what"
 */
export function checkSite(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory())
    return { htmlCount: 0, problems: [] }
  const problems = []
  const collect = (file, found) => {
    for (const { line, what } of found)
      problems.push(`${path.relative(process.cwd(), file)}:${line}  ${what}`)
  }
  const htmlFiles = filesIn(dir, '.html')
  for (const file of htmlFiles)
    collect(file, checkHtml(readFileSync(file, 'utf8')))
  for (const file of filesIn(dir, '.css'))
    collect(file, checkCss(readFileSync(file, 'utf8')))
  return { htmlCount: htmlFiles.length, problems }
}

function main() {
  const dir = path.resolve(process.argv[2] ?? 'dist-site')
  const { htmlCount, problems } = checkSite(dir)

  if (htmlCount === 0) {
    console.error(`✖ No HTML files in ${dir}. Build the site first (npm run site:build).`)
    process.exit(1)
  }

  if (problems.length > 0) {
    console.error('✖ The built site has code that the Content-Security-Policy blocks:\n')
    for (const problem of problems)
      console.error(`    ${problem}`)
    console.error('\n  Move inline code into a bundled file (a <script> or stylesheet import that Astro'
      + '\n  emits as an external file), and load fonts and styles from the site itself; see the'
      + '\n  CSP notes in astro.config.mjs and deploy/web/nginx.conf.')
    process.exit(1)
  }

  console.log(`✓ No inline code or foreign origins in ${htmlCount} HTML file(s) under ${path.relative(process.cwd(), dir) || '.'}.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  main()
