/**
 * Tests for scripts/check-inline-code.mjs: markup and CSS it must reject (among them the five ways
 * past the old regex guard that the review of PR 112 found), output it must pass, and the cases
 * where it must fail closed. `npm run site:guard` runs this before the guard itself.
 *
 *   node --test scripts/check-inline-code.test.mjs
 */

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
// eslint-disable-next-line test/no-import-node-test -- the repo has no test runner; node:test needs none
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkCss, checkHtml } from './check-inline-code.mjs'

const GUARD = fileURLToPath(new URL('./check-inline-code.mjs', import.meta.url))

/** A page around a fragment of <body> (or of <head>, when `head` is set) */
function page(body, head = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>t</title>${head}</head><body>${body}</body></html>`
}

/** Markup the guard must reject, and a part of the message it must give */
const BAD_HTML = [
  // The review's five, each of which the regex guard let through
  [
    'a script tag closed with a slash',
    page('<script/>alert(1)</script>'),
    'inline <script>',
  ],
  [
    'a style attribute after a slash',
    page('<div/style="color:red">x</div>'),
    'style="" attribute on <div>',
  ],
  [
    '" src=" inside another attribute\'s value',
    page('<script data-x=" src=">alert(1)</script>'),
    'inline <script>',
  ],
  [
    'a > inside an earlier attribute\'s value',
    page('<div title="a>b" style="color:red">x</div>'),
    'style="" attribute on <div>',
  ],
  [
    'a javascript: URL in SVG xlink:href',
    page('<svg><a xlink:href="javascript:alert(1)"><text>x</text></a></svg>'),
    'javascript: URL in xlink:href',
  ],

  // Inline code
  [
    'an inline module script',
    page('<script type="module">import "./x.js"</script>'),
    'inline <script>',
  ],
  [
    'a script of any other type',
    page('<script type="text/x-template">x</script>'),
    'inline <script>',
  ],
  [
    'an inline SVG script',
    page('<svg><script>alert(1)</script></svg>'),
    'inline <script>',
  ],
  [
    'a <style> element',
    page('', '<style>a{color:red}</style>'),
    '<style> element',
  ],
  [
    'an SVG <style> element',
    page('<svg><style>a{fill:red}</style></svg>'),
    '<style> element',
  ],
  [
    'a <style> inside <template>',
    page('<template><style>a{}</style></template>'),
    '<style> element',
  ],
  [
    'a <style> inside <noscript>',
    page('<noscript><style>a{}</style></noscript>'),
    '<style> element',
  ],
  [
    'an event handler',
    page('<button type="button" onclick="go()">x</button>'),
    'onclick="" event handler',
  ],
  [
    'an SVG event handler',
    page('<svg onload="go()"></svg>'),
    'onload="" event handler',
  ],
  [
    'a srcdoc document',
    page('<iframe srcdoc="<p>x</p>"></iframe>'),
    'srcdoc="" document',
  ],

  // javascript: URLs, however they're written
  [
    'a javascript: href',
    page('<a href="javascript:alert(1)">x</a>'),
    'javascript: URL in href',
  ],
  [
    'a javascript: href with case, spaces and an encoded tab',
    page('<a href=" JaVa&#x09;sCript:alert(1)">x</a>'),
    'javascript: URL in href',
  ],
  [
    'an SVG href',
    page('<svg><a href="javascript:alert(1)"><text>x</text></a></svg>'),
    'javascript: URL in href',
  ],
  [
    'a form action',
    page('<form action="javascript:alert(1)"></form>'),
    'javascript: URL in action',
  ],

  // Other origins
  [
    'a script from another origin',
    page('<script src="https://cdn.example/x.js"></script>'),
    '<script> from another origin',
  ],
  [
    'a data: script',
    page('<script src="data:text/javascript,alert(1)"></script>'),
    '<script> from another origin',
  ],
  [
    'a Google Fonts stylesheet',
    page('', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans">'),
    'from another origin',
  ],
  [
    'a protocol-relative stylesheet',
    page('', '<link rel="stylesheet" href="//evil.example/x.css">'),
    'from another origin',
  ],
  [
    'a stylesheet behind a backslash',
    page('', '<link rel="stylesheet" href="/\\evil.example/x.css">'),
    'from another origin',
  ],
  [
    'a preloaded font from another origin',
    page('', '<link rel="preload" as="font" href="https://fonts.gstatic.com/s/x.woff2" crossorigin>'),
    'from another origin',
  ],
  [
    'a module preload from another origin',
    page('', '<link rel="modulepreload" href="https://cdn.example/x.js">'),
    'from another origin',
  ],

  // Things that change the policy or the URLs it checks
  [
    'a <meta> policy',
    page('', '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'">'),
    '<meta> Content-Security-Policy',
  ],
  [
    'a <base> element',
    page('', '<base href="https://evil.example/">'),
    '<base> element',
  ],
]

/** CSS the guard must reject */
const BAD_CSS = [
  ['a data: font', '@font-face{font-family:x;src:url(data:font/woff2;base64,AAAA) format("woff2")}', 'font inlined as a data: URI'],
  ['a data: font of another MIME type', '@font-face{font-family:x;src:url("data:application/octet-stream;base64,AA")}', 'font inlined as a data: URI'],
  ['a font from Google Fonts', '@font-face{font-family:x;src:url(https://fonts.gstatic.com/s/x.woff2) format("woff2")}', 'font from another origin'],
  ['a font in a nested at-rule', '@supports (display:grid){@font-face{font-family:x;src:url(//evil.example/x.woff2)}}', 'font from another origin'],
  ['an @import url() of another origin', '@import url(https://fonts.googleapis.com/css2?family=X);', '@import from another origin'],
  ['an @import string of another origin', '@import "https://evil.example/x.css";', '@import from another origin'],
  ['an image of another origin', 'a{background:url(//evil.example/x.png)}', 'url() of another origin in background'],
  ['CSS that does not parse', 'a{color:red', 'can\'t parse'],
]

/** Output like the real build's, which must pass */
const GOOD_HTML = page(
  [
    '<a class="skip" href="#main">Skip</a>',
    '<main id="main"><h1 title="a>b">Luca</h1>',
    '<p>Text about &lt;script&gt; and style="" and onclick, as text.</p>',
    '<pre>&lt;style&gt;a{}&lt;/style&gt; onclick="x"</pre>',
    '<a href="/projects">Projects</a> <a href="https://github.com/lucahost">GitHub</a>',
    '<a href="mailto:someone@example.com">Email</a> <a href="/static/media/cv.pdf" download>CV</a>',
    '<svg aria-hidden="true"><use href="#icon"></use><a xlink:href="#top"><text>x</text></a></svg>',
    '<div class="filter" data-project-filter hidden><button type="button" aria-pressed="true">All</button></div>',
    '<input id="terminal-input" type="text" autocomplete="off" spellcheck="false">',
    '<template><p>Rows</p></template><noscript><p>No script</p></noscript>',
    '</main>',
    '<script type="module" src="/_astro/Terminal.abc.js"></script>',
  ].join(''),
  [
    '<meta name="description" content="Engineering manager in Zürich">',
    '<link rel="canonical" href="https://hostettler.io/">',
    '<link rel="icon" href="/favicon.ico">',
    '<link rel="stylesheet" href="/_astro/Base.abc.css">',
    '<link rel="preload" as="font" type="font/woff2" href="/_astro/ibm-plex-sans-latin-400-normal.abc.woff2" crossorigin>',
    '<script type="application/ld+json">{"@context":"https://schema.org","@type":"Person","name":"Luca \\u003c/script>"}</script>',
  ].join(''),
)

const GOOD_CSS = [
  '@font-face{font-family:IBM Plex Sans;font-style:normal;font-weight:400;src:url(/_astro/ibm-plex-sans-latin-400-normal.abc.woff2) format("woff2"),url(./ibm.woff) format("woff");unicode-range:U+0000-00FF}',
  '@font-face{font-family:Local;src:local("IBM Plex Sans")}',
  '@import "./more.css";',
  'a{background:url(data:image/svg+xml,%3Csvg%3E%3C/svg%3E) no-repeat}',
  '.x{mask:url("#m");content:"url(https://evil.example/x)"}',
].join('\n')

describe('checkHtml', () => {
  for (const [label, html, message] of BAD_HTML) {
    it(`rejects ${label}`, () => {
      const problems = checkHtml(html)
      assert.ok(problems.some(p => p.what.includes(message)), `expected "${message}", got ${JSON.stringify(problems)}`)
    })
  }

  it('passes output like the real build\'s', () => {
    assert.deepEqual(checkHtml(GOOD_HTML), [])
  })

  it('reports the line of the element', () => {
    const [problem] = checkHtml('<!doctype html>\n<html>\n<body>\n<div style="x"></div>\n</body></html>')
    assert.equal(problem.line, 4)
  })
})

describe('checkCss', () => {
  for (const [label, css, message] of BAD_CSS) {
    it(`rejects ${label}`, () => {
      const problems = checkCss(css)
      assert.ok(problems.some(p => p.what.includes(message)), `expected "${message}", got ${JSON.stringify(problems)}`)
    })
  }

  it('passes self-hosted fonts, data: images and local references', () => {
    assert.deepEqual(checkCss(GOOD_CSS), [])
  })
})

describe('the command', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'check-inline-code-'))
  after(() => rmSync(root, { recursive: true, force: true }))

  /** A directory with these files in it */
  function site(name, files) {
    const dir = path.join(root, name)
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
      writeFileSync(path.join(dir, file), text)
    }
    mkdirSync(dir, { recursive: true })
    return dir
  }

  function run(dir) {
    return spawnSync(process.execPath, [GUARD, dir], { encoding: 'utf8' })
  }

  it('passes a clean site', () => {
    const result = run(site('good', { 'index.html': GOOD_HTML, 'about.html': GOOD_HTML, '_astro/Base.css': GOOD_CSS }))
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /2 HTML file\(s\)/)
  })

  it('fails on a bad page, naming the file and line', () => {
    const result = run(site('bad-html', {
      'index.html': GOOD_HTML,
      'sub/about.html': page('\n<script/>alert(1)</script>'),
    }))
    assert.equal(result.status, 1)
    assert.match(result.stderr, /about\.html:2 {2}inline <script>/)
  })

  it('fails on bad CSS beside good pages', () => {
    const result = run(site('bad-css', { 'index.html': GOOD_HTML, '_astro/x.css': BAD_CSS[0][1] }))
    assert.equal(result.status, 1)
    assert.match(result.stderr, /x\.css:1 {2}font inlined/)
  })

  it('fails closed on a directory without HTML', () => {
    const result = run(site('empty', { '_astro/x.css': GOOD_CSS }))
    assert.equal(result.status, 1)
    assert.match(result.stderr, /No HTML files/)
  })

  it('fails closed on a missing directory', () => {
    const result = run(path.join(root, 'missing'))
    assert.equal(result.status, 1)
    assert.match(result.stderr, /No HTML files/)
  })
})
