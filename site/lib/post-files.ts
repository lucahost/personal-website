/**
 * The files of src/content/posts/ as the `posts` collection reads them (site/content.config.ts).
 * A post is `<name>.md`, or `<name>/index.md` with its images beside it, and its name is its
 * address: /writing/<name>. So a name holds only lowercase letters, digits and hyphens, and the
 * build fails on any other, or on a Markdown file the collection wouldn't read, rather than
 * change an address or skip a post without a word.
 * @module site/lib/post-files
 */

import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

/** The files the collection reads, relative to src/content/posts/ */
export const POST_PATTERNS = ['*.md', '*/index.md']

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const NAME_RULE = 'only lowercase letters, digits and hyphens, such as my-post.md or my-post/index.md'
const MARKDOWN = /\.(?:md|mdx|markdown|mdown|mkd)$/i

/** A post's id, its address under /writing/: the file's name, or for an index.md its folder's */
export function postId(entry: string): string {
  const inFolder = entry.endsWith('/index.md')
  const name = inFolder
    ? entry.slice(0, -'/index.md'.length)
    : entry.replace(/\.md$/, '')
  if (!NAME.test(name)) {
    throw new Error(`src/content/posts/${entry}: "${name}" can't be an address. A post's ${inFolder ? 'folder' : 'file'} `
      + `name is its address (/writing/<name>), so it holds ${NAME_RULE}. Rename it.`)
  }
  return name
}

/** Markdown files under `dir` that POST_PATTERNS don't take: a .MD, a .mdx, a file in a subfolder */
export function strayPostFiles(dir: URL): string[] {
  const root = fileURLToPath(dir)
  let entries
  try {
    entries = readdirSync(root, { recursive: true, withFileTypes: true })
  }
  catch {
    return []
  }
  return entries
    .filter(entry => entry.isFile() && MARKDOWN.test(entry.name))
    .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .filter(file => !/^[^/]+\.md$/.test(file) && !/^[^/]+\/index\.md$/.test(file))
    .sort()
}

/** The message for strayPostFiles */
export function strayPostFilesMessage(files: string[]): string {
  return `src/content/posts/: ${files.join(', ')}: not a post the site would build. A post is <name>.md or `
    + `<name>/index.md, its name holding ${NAME_RULE}; images and other files go in the post's folder.`
}

// The front matter, as Astro finds it (YAML between --- lines at the top)
const FRONT_MATTER = /(?:^\uFEFF?|^\s*\n)---([\s\S]*?\n)---/

/**
 * `data` with `date` and `updated` as the post's file writes them. Astro's YAML reads a day such as
 * 2027-01-14 as a date, and reads 2027-02-30 as 2 March and 2027-13-01 as 1 January 2028; the
 * schema checks the text instead, so that only a real day passes.
 */
export function withWrittenDates<T extends Record<string, unknown>>(data: T, filePath: string | undefined): T {
  if (!filePath)
    return data
  const match = FRONT_MATTER.exec(readFileSync(filePath, 'utf8'))
  // The core schema has no timestamps: a day stays the text it is
  const written: unknown = match && parse(match[1], { schema: 'core', merge: true })
  if (!written || typeof written !== 'object')
    return data
  const result: Record<string, unknown> = { ...data }
  for (const key of ['date', 'updated']) {
    if (key in written)
      result[key] = (written as Record<string, unknown>)[key]
  }
  return result as T
}
