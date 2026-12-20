/**
 * The rules on the posts (site/content.config.ts, site/lib/post-files.ts), each case as Astro runs
 * it: `astro sync`, which loads the collection and checks every post's file name and front matter
 * as a build does, in a copy of the site holding only the case's posts. And the feed's escaping
 * (site/lib/xml.ts). `npm run test:posts`, in CI.
 */

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
// eslint-disable-next-line test/no-import-node-test -- the repo has no test runner; node:test needs none
import { after, before, describe, it } from 'node:test'
import { escapeXml } from '../site/lib/xml.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const DAY_MS = 24 * 60 * 60 * 1000
let site

/** The day `days` from today (UTC), as YYYY-MM-DD */
function dayFromNow(days) {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10)
}

/** A post's file: valid unless `date` or `extra` (more lines of front matter) make it not */
function post({ date = dayFromNow(0), extra = '' } = {}) {
  return `---\ntitle: A post\ndescription: A line about it\ndate: ${date}\n${extra}---\n\nSome text.\n`
}

/** `astro sync` over these posts (file name → content): its exit status and output */
function sync(files) {
  const posts = path.join(site, 'src/content/posts')
  rmSync(posts, { recursive: true, force: true })
  // Astro's cache would skip the checks on a file it has seen before
  rmSync(path.join(site, 'node_modules/.astro'), { recursive: true, force: true })
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(posts, file)), { recursive: true })
    writeFileSync(path.join(posts, file), text)
  }
  const run = spawnSync(process.execPath, ['scripts/astro.mjs', 'sync'], {
    cwd: site,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  })
  return { status: run.status, output: `${run.stdout}${run.stderr}` }
}

function assertFails(files, ...messages) {
  const { status, output } = sync(files)
  assert.notEqual(status, 0, `astro sync passed:\n${output}`)
  for (const message of messages)
    assert.ok(output.includes(message), `no "${message}" in:\n${output}`)
}

describe('the posts collection, as astro sync reads it', () => {
  before(() => {
    site = mkdtempSync(path.join(tmpdir(), 'posts-test-'))
    for (const entry of [
      'astro.config.mjs',
      'package.json',
      'tsconfig.json',
      'site',
      'scripts/astro.mjs',
    ])
      cpSync(path.join(ROOT, entry), path.join(site, entry), { recursive: true })
    for (const entry of readdirSync(path.join(ROOT, 'src')).filter(entry => entry !== 'content'))
      cpSync(path.join(ROOT, 'src', entry), path.join(site, 'src', entry), { recursive: true })
    // A link per package, so that Astro's cache (node_modules/.astro) is the copy's own
    mkdirSync(path.join(site, 'node_modules'))
    for (const name of readdirSync(path.join(ROOT, 'node_modules')).filter(name => !name.startsWith('.')))
      symlinkSync(path.join(ROOT, 'node_modules', name), path.join(site, 'node_modules', name))
  })
  after(() => rmSync(site, { recursive: true, force: true }))

  it('passes posts by both layouts, one dated tomorrow, and a draft dated next month', () => {
    const { status, output } = sync({
      'a-post.md': post(),
      'post-2/index.md': post({
        date: dayFromNow(1),
        extra: 'updated: 2099-01-01\ndraft: true\n',
      }),
      'tomorrow.md': post({
        date: dayFromNow(1),
      }),
      'later/index.md': post({
        date: dayFromNow(30),
        extra: 'draft: true\n',
      }),
    })
    assert.equal(status, 0, output)
  })

  it('fails on a key it does not know, such as a mistyped draft', () => {
    assertFails({
      'a-post.md': post({ extra: 'darft: true\n' }),
    }, 'darft: not a front matter key', 'a mistyped draft')
    assertFails({
      'a-post.md': post({ extra: 'slug: elsewhere\n' }),
    }, 'slug: not a front matter key')
  })

  it('fails on a date that is not a real day written as YYYY-MM-DD', () => {
    assertFails({
      'a-post.md': post({ date: '14 Janvier' }),
    }, 'date: "14 Janvier" is not a day written as YYYY-MM-DD')
    // YAML would read these as 2 March 2027 and 4 January 2026
    assertFails({
      'a-post.md': post({ date: '2027-02-30' }),
    }, 'date: "2027-02-30" is not a day')
    assertFails({
      'a-post.md': post({ date: '2026-1-4' }),
    }, 'date: "2026-1-4" is not a day')
    assertFails({
      'a-post.md': post({ date: '2026-01-04T10:00:00Z' }),
    }, 'is not a day written as YYYY-MM-DD')
    assertFails({
      'a-post.md': post({ date: '20260104' }),
    }, 'date: a day written as YYYY-MM-DD')
    assertFails({
      'a-post.md': post({ extra: 'updated: soon\n' }),
    }, 'updated: "soon" is not a day')
  })

  it('fails on a published post dated more than a day ahead, saying there is no scheduling', () => {
    const ahead = dayFromNow(2)
    assertFails({
      'a-post.md': post({ date: ahead }),
    }, `date: ${ahead} is more than a day ahead`, 'the site has no scheduling', 'keep the post a draft')
    assertFails({
      'a-post.md': post({ extra: `updated: ${ahead}\n` }),
    }, `updated: ${ahead} is more than a day ahead`)
  })

  it('fails on a file name that is not an address, rather than change it', () => {
    for (const file of ['My Post.md', 'v1.2.md', 'über.md']) {
      assertFails({
        [file]: post(),
      }, `src/content/posts/${file}:`, 'can\'t be an address', 'lowercase letters, digits and hyphens')
    }
    assertFails({
      'My-Post/index.md': post(),
    }, 'src/content/posts/My-Post/index.md: "My-Post" can\'t be an address', 'folder name')
  })

  it('fails on a Markdown file the collection would skip', () => {
    for (const file of ['a-post.MD', 'a-post/notes.md']) {
      assertFails({
        [file]: post(),
      }, `${file}: not a post the site would build`)
    }
  })
})

describe('escapeXml', () => {
  it('escapes the five special characters', () => {
    assert.equal(escapeXml('A & B <i> "q" it\'s ]]>'), 'A &amp; B &lt;i&gt; &quot;q&quot; it&apos;s ]]&gt;')
  })

  it('drops what XML cannot hold, keeps tab, line breaks and the rest of Unicode', () => {
    assert.equal(escapeXml('a\u0000b\u0008c\u000Bd\u000Ce\u001Ff\uFFFEg\uFFFF'), 'abcdefg')
    assert.equal(escapeXml('tab\there\nline\r— Zürich 日本語 😀'), 'tab\there\nline\r— Zürich 日本語 😀')
  })
})
