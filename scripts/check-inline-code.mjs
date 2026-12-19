/**
 * Guard the built site against the Content-Security-Policy: fail the build on what the policy
 * would block in the HTML and CSS it emits.
 *
 * The policy is read from deploy/web/nginx.conf, the header the site is served with, so the guard
 * follows it when it changes. Every check below matches against the directive the browser would
 * use (with CSP3's fallbacks to default-src). A static page can't know the per-response nonce,
 * which is Cloudflare's alone, so nothing inline is allowed while the policy has no
 * 'unsafe-inline'.
 *
 *   HTML (parsed with parse5, the way a browser parses it, so odd markup can't hide a tag or an
 *   attribute from the check):
 *   - inline code: a <script> without a source (a JSON-LD data block, type="application/ld+json",
 *     is data and allowed), <style> elements, style="" attributes, event handlers (onclick="…")
 *     and javascript: URLs. An HTML script loads from src only; an SVG script from href or
 *     xlink:href.
 *   - what a page loads, against its directive: scripts and module preloads (script-src),
 *     stylesheets (style-src), preloads by their `as`, images (img src and srcset, picture
 *     sources, input type=image, video poster, SVG image and feImage, link rel=icon, legacy
 *     background=""), media (video, audio, source, track), frames (iframe, frame), link
 *     rel=manifest and rel=prefetch, form action and formaction (form-action), and <a ping>
 *     (connect-src). <object>, <embed> and <applet> fail outright while object-src is 'none'.
 *   - srcdoc="" documents, <base> (base-uri) and a <meta> Content-Security-Policy (it would apply
 *     on top of the header and block Cloudflare's nonce scripts)
 *
 *   CSS (parsed with PostCSS, values tokenised as a browser does, CSS escapes decoded, so
 *   u\72l(…) is url(…)):
 *   - fonts in @font-face (font-src; a data: font is caught by it), @import (style-src), and every
 *     other image reference (img-src): url(), and the strings in image-set(), -webkit-image-set(),
 *     image() and src()
 *
 * Not covered: the .js files (their imports, fetch() and eval), .svg files and other file types,
 * and an absolute URL on the site's own domain counts as another origin (see SITE_ORIGIN_NOTE).
 * It fails closed: on a missing directory, on no HTML file, on CSS it can't parse, and on a
 * policy it can't find.
 *
 *   node scripts/check-inline-code.mjs dist
 *
 * scripts/check-inline-code.test.mjs runs it over pages that must pass and pages that must fail;
 * `npm run guard` runs that first.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parse as parseHtml } from 'parse5'
import postcss from 'postcss'

/** The nginx config whose Content-Security-Policy header the site is served with */
export const NGINX_CONF = fileURLToPath(new URL('../deploy/web/nginx.conf', import.meta.url))

/**
 * Any origin stands in for the site's own: a page's own files are written relative to it.
 * SITE_ORIGIN_NOTE: an absolute https://hostettler.io/… URL is not 'self' everywhere: host nginx
 * serves the site on www.hostettler.io too, where 'self' is https://www.hostettler.io and the
 * browser would block it. So it counts as another origin here.
 */
const PAGE = new URL('https://site.invalid/dir/page.html')

const SVG = 'http://www.w3.org/2000/svg'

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

/** CSP3's fallback lists: the directive a fetch uses, then the ones it falls back to */
const FALLBACK = {
  'script-src': ['script-src', 'default-src'],
  'style-src': ['style-src', 'default-src'],
  'img-src': ['img-src', 'default-src'],
  'font-src': ['font-src', 'default-src'],
  'connect-src': ['connect-src', 'default-src'],
  'media-src': ['media-src', 'default-src'],
  'frame-src': ['frame-src', 'child-src', 'default-src'],
  'manifest-src': ['manifest-src', 'default-src'],
  'object-src': ['object-src', 'default-src'],
  'prefetch': ['default-src'],
  // No fallback: absent means anything goes
  'form-action': ['form-action'],
  'base-uri': ['base-uri'],
}

/** `<link rel=preload as=…>`: the directive of each destination (no `as` is taken as script) */
const PRELOAD_AS = {
  script: 'script-src',
  style: 'style-src',
  font: 'font-src',
  image: 'img-src',
  fetch: 'connect-src',
  audio: 'media-src',
  video: 'media-src',
  track: 'media-src',
}

/**
 * Parse a Content-Security-Policy value into { directive: [source, …] }.
 * @param {string} value
 */
export function parsePolicy(value) {
  const policy = {}
  for (const part of value.split(';')) {
    const [name, ...sources] = part.trim().split(/\s+/)
    if (name && !(name.toLowerCase() in policy))
      policy[name.toLowerCase()] = sources
  }
  return policy
}

/**
 * The policy of the add_header Content-Security-Policy line in an nginx config.
 * @param {string} file
 */
export function loadPolicy(file = NGINX_CONF) {
  const conf = readFileSync(file, 'utf8')
  const match = conf.match(/^\s*add_header\s+Content-Security-Policy\s+"([^"]+)"/m)
  if (!match)
    throw new Error(`No add_header Content-Security-Policy in ${file}`)
  return parsePolicy(match[1])
}

let defaultPolicy
function realPolicy() {
  defaultPolicy ??= loadPolicy()
  return defaultPolicy
}

/** The URL a browser would resolve, or undefined if it can't */
function resolve(value) {
  try {
    return new URL(value, PAGE)
  }
  catch {
    return undefined
  }
}

/** The source list that governs a fetch, or undefined if no directive restricts it */
function sourceList(policy, directive) {
  const name = FALLBACK[directive].find(d => d in policy)
  return name && { name, sources: policy[name] }
}

const isKeyword = source => source.startsWith('\'')
const isNonceOrHash = source => /^'(?:nonce|sha256|sha384|sha512)-/i.test(source) || source.includes('$request_id')

/** Whether a URL matches one host-source or scheme-source (CSP3 §6.7.2, the parts the site can use) */
function matchesSource(url, source) {
  const scheme = source.match(/^([a-z][a-z0-9+.-]*):$/i)
  if (scheme)
    return url.protocol === `${scheme[1].toLowerCase()}:`
  if (source === '*')
    return ['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)
  const parts = source.match(/^(?:([a-z][a-z0-9+.-]*):\/\/)?(\*\.)?([^/:]+)(?::(\d+|\*))?(\/.*)?$/i)
  if (!parts)
    return false
  const [, sourceScheme, wildcard, sourceHost, port, sourcePath] = parts
  // Without a scheme, http and https; http also admits https
  const schemes = sourceScheme?.toLowerCase() === 'http' || !sourceScheme
    ? ['http:', 'https:']
    : [`${sourceScheme.toLowerCase()}:`]
  if (!schemes.includes(url.protocol))
    return false
  const host = sourceHost.toLowerCase()
  if (wildcard
    ? !url.hostname.endsWith(`.${host}`)
    : url.hostname !== host) {
    return false
  }
  // Without a port, the default one only
  const urlPort = url.port || (url.protocol === 'https:'
    ? '443'
    : '80')
  if (port
    ? port !== '*' && urlPort !== port
    : url.port !== '') {
    return false
  }
  // A path ending in / admits what is under it; any other path only itself
  if (!sourcePath)
    return true
  return sourcePath.endsWith('/')
    ? url.pathname.startsWith(sourcePath)
    : url.pathname === sourcePath
}

/** Whether the policy allows a fetch of `value` under `directive` */
function allows(policy, directive, value) {
  const list = sourceList(policy, directive)
  if (!list)
    return true
  const url = resolve(value)
  if (!url)
    return false
  return list.sources.some(source => source === '\'self\''
    ? url.origin === PAGE.origin
    : !isKeyword(source) && !isNonceOrHash(source) && matchesSource(url, source))
}

/** Whether the policy allows inline code under `directive` ('unsafe-inline', and no nonce or hash, which disable it) */
function allowsInline(policy, directive) {
  const list = sourceList(policy, directive)
  if (!list)
    return true
  return list.sources.includes('\'unsafe-inline\'') && !list.sources.some(isNonceOrHash)
}

/** How a source list reads in a message: "img-src 'self' data:" */
function describe(policy, directive) {
  const list = sourceList(policy, directive)
  return `${list.name} ${list.sources.join(' ') || '(empty)'}`
}

/** The URLs of a srcset, as the HTML spec splits it (a data: URL may contain commas) */
function srcsetUrls(value) {
  const urls = []
  let i = 0
  while (i < value.length) {
    while (i < value.length && /[\s,]/.test(value[i]))
      i++
    const start = i
    while (i < value.length && !/\s/.test(value[i]))
      i++
    let url = value.slice(start, i)
    if (url.endsWith(',')) {
      url = url.replace(/,+$/, '')
    }
    else {
      let depth = 0
      for (; i < value.length; i++) {
        if (value[i] === '(')
          depth++
        else if (value[i] === ')')
          depth--
        else if (value[i] === ',' && depth <= 0)
          break
      }
    }
    if (url)
      urls.push(url)
  }
  return urls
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
 * What an element fetches, as [directive, url, label] (scripts and <object> are checked apart).
 * @param {string} name the tag name
 * @param {Map<string, string>} attrs
 * @param {object} element the parse5 element (for its namespace and parent)
 */
function fetchesOf(name, attrs, element) {
  const out = []
  const add = (directive, attr, value = attrs.get(attr)) => {
    if (value !== undefined && value.trim() !== '') {
      out.push([
        directive,
        value.trim(),
        `<${name} ${attr}>`,
      ])
    }
  }
  const addSrcset = (directive, attr) => {
    for (const url of srcsetUrls(attrs.get(attr) ?? ''))
      add(directive, attr, url)
  }
  const svg = element.namespaceURI === SVG
  const parent = element.parentNode?.tagName?.toLowerCase()

  if (svg) {
    if (name === 'image' || name === 'feimage') {
      add('img-src', attrs.has('href')
        ? 'href'
        : 'xlink:href')
    }
    return out
  }
  switch (name) {
    case 'link': {
      const rels = (attrs.get('rel') ?? '').toLowerCase().split(/\s+/)
      if (rels.includes('stylesheet'))
        add('style-src', 'href')
      if (rels.some(rel => [
        'icon',
        'apple-touch-icon',
        'apple-touch-icon-precomposed',
        'mask-icon',
      ].includes(rel))) {
        add('img-src', 'href')
      }
      if (rels.includes('manifest'))
        add('manifest-src', 'href')
      if (rels.includes('prefetch') || rels.includes('prerender'))
        add('prefetch', 'href')
      if (rels.includes('modulepreload'))
        add('script-src', 'href')
      if (rels.includes('preload')) {
        const directive = PRELOAD_AS[attrs.get('as')?.trim().toLowerCase() ?? 'script'] ?? 'script-src'
        add(directive, 'href')
        if (directive === 'img-src')
          addSrcset('img-src', 'imagesrcset')
      }
      break
    }
    case 'img':
      add('img-src', 'src')
      addSrcset('img-src', 'srcset')
      break
    case 'source':
      if (parent === 'picture')
        addSrcset('img-src', 'srcset')
      else
        add('media-src', 'src')
      break
    case 'input':
      if (attrs.get('type')?.trim().toLowerCase() === 'image')
        add('img-src', 'src')
      add('form-action', 'formaction')
      break
    case 'button':
      add('form-action', 'formaction')
      break
    case 'form':
      add('form-action', 'action')
      break
    case 'video':
      add('media-src', 'src')
      add('img-src', 'poster')
      break
    case 'audio':
    case 'track':
      add('media-src', 'src')
      break
    case 'iframe':
    case 'frame':
      add('frame-src', 'src')
      break
    case 'a':
    case 'area':
      for (const url of (attrs.get('ping') ?? '').split(/\s+/).filter(Boolean))
        add('connect-src', 'ping', url)
      break
  }
  if (attrs.has('background'))
    add('img-src', 'background')
  return out
}

/**
 * The problems in one HTML document, as { line, what }.
 * @param {string} html
 * @param {object} [policy] the parsed policy; the real one by default
 */
export function checkHtml(html, policy = realPolicy()) {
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
      // An HTML script loads from src only (a browser ignores href on it); an SVG script from href
      // or xlink:href
      const src = element.namespaceURI === SVG
        ? attrs.get('href') ?? attrs.get('xlink:href')
        : attrs.get('src')
      const isData = attrs.get('type')?.trim().toLowerCase() === 'application/ld+json'
      if (src === undefined && !isData && !allowsInline(policy, 'script-src'))
        report('inline <script> (no src)')
      else if (src !== undefined && !allows(policy, 'script-src', src))
        report(`<script> from another origin: ${src} (${describe(policy, 'script-src')})`)
    }
    if (name === 'style' && !allowsInline(policy, 'style-src'))
      report('<style> element')
    if (name === 'base' && sourceList(policy, 'base-uri'))
      report(`<base> element (the policy has ${describe(policy, 'base-uri')})`)
    if (name === 'meta' && attrs.get('http-equiv')?.trim().toLowerCase() === 'content-security-policy')
      report('<meta> Content-Security-Policy (it would apply on top of the header)')
    if (['object', 'embed', 'applet'].includes(name)) {
      const list = sourceList(policy, 'object-src')
      if (list && list.sources.length === 1 && list.sources[0] === '\'none\'') {
        report(`<${name}> element (the policy has ${describe(policy, 'object-src')})`)
      }
      else {
        for (const attr of ['data', 'src'].filter(a => attrs.has(a))) {
          if (!allows(policy, 'object-src', attrs.get(attr)))
            report(`<${name} ${attr}> from another origin: ${attrs.get(attr)} (${describe(policy, 'object-src')})`)
        }
      }
    }

    for (const [directive, url, label] of fetchesOf(name, attrs, element)) {
      if (resolve(url)?.protocol === 'javascript:')
        continue // reported below
      if (!allows(policy, directive, url)) {
        const where = name === 'link'
          ? `<link rel="${attrs.get('rel')}">`
          : label
        report(`${where} from another origin: ${url} (${describe(policy, directive)})`)
      }
    }

    for (const [attr, value] of attrs) {
      if (attr === 'style' && !allowsInline(policy, 'style-src'))
        report(`style="" attribute on <${name}>`)
      else if (attr.startsWith('on') && !allowsInline(policy, 'script-src'))
        report(`${attr}="" event handler on <${name}>`)
      else if (attr === 'srcdoc')
        report(`srcdoc="" document on <${name}>`)
      else if (URL_ATTRIBUTES.has(attr) && resolve(value)?.protocol === 'javascript:')
        report(`javascript: URL in ${attr}="" on <${name}>`)
    }
  }
  return problems
}

/** A string with its CSS escapes decoded (\72 is r, \" is ") */
function unescapeCss(text) {
  return text.replace(/\\(?:([0-9a-f]{1,6})[ \t\n\r\f]?|(\r\n|[\n\r\f])|([\s\S]))/gi, (_, hex, newline, char) => {
    if (newline)
      return ''
    if (char !== undefined)
      return char
    const code = Number.parseInt(hex, 16)
    return code === 0 || code > 0x10FFFF || (code >= 0xD800 && code <= 0xDFFF)
      ? '\uFFFD'
      : String.fromCodePoint(code)
  })
}

/** Functions whose string arguments are image URLs (url() and src() take one URL) */
const URL_STRING_FUNCTIONS = new Set([
  'url',
  'src',
  'image-set',
  '-webkit-image-set',
  'image',
])

const CSS_SPACE = /[ \t\n\r\f]/

/**
 * An unquoted url(…) as the CSS tokenizer consumes it, from just after "url(": its URL (escapes
 * decoded) and its length up to and including ")" (an unterminated one runs to the end of the
 * value), or undefined for a quoted url("…"), which is a function with a string in it, or a bad
 * one, which a browser drops.
 */
function unquotedUrl(rest) {
  let i = 0
  while (CSS_SPACE.test(rest[i] ?? ''))
    i++
  if (rest[i] === '"' || rest[i] === '\'')
    return undefined
  let raw = ''
  while (i < rest.length) {
    const char = rest[i]
    if (char === ')') {
      return {
        url: unescapeCss(raw),
        length: i + 1,
      }
    }
    if (char === '\\') {
      // An escape: up to six hex digits and one space after them, or one other character
      const escape = rest.slice(i).match(/^\\(?:[0-9a-f]{1,6}[ \t\n\r\f]?|[^0-9a-f\n\r\f])/i)
      if (!escape)
        return undefined
      raw += escape[0]
      i += escape[0].length
    }
    else if (CSS_SPACE.test(char)) {
      // Spaces may only end the URL
      while (CSS_SPACE.test(rest[i] ?? ''))
        i++
      if (i >= rest.length || rest[i] === ')') {
        return {
          url: unescapeCss(raw),
          length: i + 1,
        }
      }
      return undefined
    }
    else if (char === '"' || char === '\'' || char === '(') {
      return undefined
    }
    else {
      raw += char
      i++
    }
  }
  // Unterminated at the end of the value: still a URL to a browser
  return {
    url: unescapeCss(raw),
    length: i,
  }
}

/**
 * The URLs a CSS value references, as a browser tokenises it: url(…) tokens, and the strings
 * inside url(), src(), image-set(), -webkit-image-set() and image(), with escapes decoded. A
 * string anywhere else (content: "url(…)") is not a URL.
 */
function urlsIn(value) {
  const urls = []
  const stack = []
  const ident = String.raw`(?:[-\w\u0080-\uFFFF]|\\(?:[0-9a-f]{1,6}[ \t\n\r\f]?|[^\n\r\f0-9a-f]))+`
  const tokens = new RegExp(String.raw`\/\*[\s\S]*?(?:\*\/|$)|"((?:[^"\\\n]|\\[\s\S])*)"?|'((?:[^'\\\n]|\\[\s\S])*)'?|(${ident})\(|([()])`, 'gi')
  for (let m = tokens.exec(value); m; m = tokens.exec(value)) {
    const [, double, single, fn, paren] = m
    if (fn !== undefined) {
      const name = unescapeCss(fn).toLowerCase()
      // An unquoted url(…) is one token: its contents are the URL
      const unquoted = name === 'url'
        ? unquotedUrl(value.slice(tokens.lastIndex))
        : undefined
      if (unquoted) {
        urls.push(unquoted.url)
        tokens.lastIndex += unquoted.length
      }
      else {
        stack.push(name)
      }
    }
    else if (paren === '(') {
      stack.push('')
    }
    else if (paren === ')') {
      stack.pop()
    }
    else if ((double ?? single) !== undefined && URL_STRING_FUNCTIONS.has(stack.at(-1))) {
      urls.push(unescapeCss(double ?? single))
    }
  }
  return urls
}

/**
 * The problems in one stylesheet, as { line, what }.
 * @param {string} css
 * @param {object} [policy] the parsed policy; the real one by default
 */
export function checkCss(css, policy = realPolicy()) {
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
    // @import url(…), or @import "…" (a string at the top level, which urlsIn leaves out)
    const quoted = rule.params.match(/^\s*(?:"((?:[^"\\]|\\[\s\S])*)"|'((?:[^'\\]|\\[\s\S])*)')/)
    const target = urlsIn(rule.params)[0] ?? (quoted && unescapeCss(quoted[1] ?? quoted[2]))
    if (target == null || !allows(policy, 'style-src', target))
      problems.push({ line: rule.source?.start?.line ?? 0, what: `@import from another origin: ${rule.params} (${describe(policy, 'style-src')})` })
  })

  root.walkDecls((decl) => {
    const inFontFace = decl.parent?.type === 'atrule' && decl.parent.name.toLowerCase() === 'font-face'
    const directive = inFontFace ? 'font-src' : 'img-src'
    for (const url of urlsIn(decl.value)) {
      const line = decl.source?.start?.line ?? 0
      if (allows(policy, directive, url))
        continue
      if (inFontFace && resolve(url)?.protocol === 'data:')
        problems.push({ line, what: `font inlined as a data: URI (${describe(policy, directive)})` })
      else if (inFontFace)
        problems.push({ line, what: `font from another origin: ${url} (${describe(policy, directive)})` })
      else
        problems.push({ line, what: `image from another origin in ${decl.prop}: ${url} (${describe(policy, directive)})` })
    }
  })
  return problems
}

// What nginx serves as a page: deploy/web/mime.types has text/html for html, htm and shtml, and
// application/xhtml+xml for xhtml, in any case. This check reads *.html only, and only *.html pages
// are kept from a 304 (deploy/web/nginx.conf), so a page of the build named otherwise fails it.
// Astro names every page .html.
const PAGE_NAME = /\.(?:html?|shtml|xhtml)$/i

function filesIn(root, matches) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && matches(entry.name))
    .map(entry => path.join(entry.parentPath, entry.name))
}

/**
 * Check every .html and .css file under a directory against the real policy.
 * @param {string} dir
 * @returns {{ htmlCount: number, problems: string[] }} problems as "file:line  what"
 * @throws {Error} on a page not named .html (an .htm, an .HTML, …)
 */
export function checkSite(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory())
    return { htmlCount: 0, problems: [] }
  const misnamed = filesIn(dir, name => PAGE_NAME.test(name) && !name.endsWith('.html'))
  if (misnamed.length > 0) {
    throw new Error(`Pages not named .html: ${misnamed.map(file => path.relative(process.cwd(), file)).join(', ')}. `
      + 'nginx serves them as pages, but only .html pages are checked here and kept from a 304 '
      + '(deploy/web/nginx.conf). Name them .html.')
  }
  const policy = realPolicy()
  const problems = []
  const collect = (file, found) => {
    for (const { line, what } of found)
      problems.push(`${path.relative(process.cwd(), file)}:${line}  ${what}`)
  }
  const htmlFiles = filesIn(dir, name => name.endsWith('.html'))
  for (const file of htmlFiles)
    collect(file, checkHtml(readFileSync(file, 'utf8'), policy))
  for (const file of filesIn(dir, name => name.endsWith('.css')))
    collect(file, checkCss(readFileSync(file, 'utf8'), policy))
  return { htmlCount: htmlFiles.length, problems }
}

function main() {
  const dir = path.resolve(process.argv[2] ?? 'dist')
  let result
  try {
    result = checkSite(dir)
  }
  catch (error) {
    console.error(`✖ ${error.message}`)
    process.exit(1)
  }
  const { htmlCount, problems } = result

  if (htmlCount === 0) {
    console.error(`✖ No HTML files in ${dir}. Build the site first (npm run build).`)
    process.exit(1)
  }

  if (problems.length > 0) {
    console.error('✖ The built site has code that the Content-Security-Policy blocks:\n')
    for (const problem of problems)
      console.error(`    ${problem}`)
    console.error('\n  Move inline code into a bundled file (a <script> or stylesheet import that Astro'
      + '\n  emits as an external file), and load everything from the site itself, written relative'
      + '\n  to it; see the CSP notes in astro.config.mjs and deploy/web/nginx.conf.')
    process.exit(1)
  }

  console.log(`✓ Nothing the Content-Security-Policy blocks in ${htmlCount} HTML file(s) and their CSS under ${path.relative(process.cwd(), dir) || '.'}.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href)
  main()
