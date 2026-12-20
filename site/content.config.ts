/**
 * The content collections. `posts`: one Markdown file per post in src/content/posts/, either
 * `<name>.md` or `<name>/index.md` with the post's images beside it. The name is the address
 * (src/content/posts/team-topologies.md is /writing/team-topologies). README.md, "How to publish a
 * post", has the front matter.
 *
 * The build fails, saying what to change, on what would otherwise publish something other than
 * what the author wrote:
 * - a name that isn't an address, or a Markdown file the collection wouldn't read
 *   (lib/post-files.ts), where Astro would change the address or skip the post;
 * - a key the schema doesn't know, which Astro would drop: `darft: true` would publish a draft;
 * - a date that isn't a real day written as YYYY-MM-DD (JavaScript would read "14 Janvier" as
 *   2001, YAML 2027-02-30 as 2 March);
 * - a published post dated more than a day ahead: the site has no scheduling, so it would go
 *   live at once under a date to come.
 * @module site/content.config
 */

import type { Loader } from 'astro/loaders'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'
import { SHOW_DRAFTS } from './lib/drafts'
import { POST_PATTERNS, postId, strayPostFiles, strayPostFilesMessage, withWrittenDates } from './lib/post-files'

const POSTS_DIR = './src/content/posts/'
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * The glob loader with the checks on the files around it, and the drafts taken out after it ran
 * (unless SHOW_DRAFTS). Taken out of the store, a draft is in no page, feed or sitemap, and its
 * images aren't built either: Astro emits the images of the entries left in the store. This also
 * drops a draft that a drafts build left in Astro's cache.
 */
function postsLoader(): Loader {
  const loader = glob({
    base: POSTS_DIR,
    pattern: POST_PATTERNS,
    generateId: ({ entry }) => postId(entry),
  })
  return {
    name: 'posts-loader',
    async load(context) {
      const stray = strayPostFiles(new URL(POSTS_DIR, context.config.root))
      if (stray.length > 0)
        throw new Error(strayPostFilesMessage(stray))
      await loader.load({
        ...context,
        // The schema checks the dates as the file writes them, not as YAML read them
        parseData: props => context.parseData({
          ...props,
          data: withWrittenDates(props.data, props.filePath),
        }),
      })
      if (SHOW_DRAFTS)
        return
      for (const [id, entry] of context.store.entries()) {
        if (entry.data.draft === true)
          context.store.delete(id)
      }
    },
  }
}

/** A day as the front matter writes it, 2027-01-14 (midnight UTC); nothing else passes */
function day() {
  return z.string({ error: 'a day written as YYYY-MM-DD (such as 2027-01-14)' })
    .superRefine((text, ctx) => {
      const [, year, month, date] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)?.map(Number) ?? []
      const parsed = new Date(Date.UTC(year, month - 1, date))
      if (!year || parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== date)
        ctx.addIssue({ code: 'custom', message: `"${text}" is not a day written as YYYY-MM-DD (such as 2027-01-14)` })
    })
    .transform(text => new Date(`${text}T00:00:00.000Z`))
}

const posts = defineCollection({
  loader: postsLoader(),
  schema: ({ image }) => {
    const fields = {
      title: z.string().min(1),
      /** The line under the title in lists, the meta description and the social preview's text */
      description: z.string().min(1).max(160),
      /** The day it's published; posts are listed newest first */
      date: day(),
      /** The day of the last change worth mentioning */
      updated: day().optional(),
      draft: z.boolean().default(false),
      tags: z.array(z.string().min(1)).default([]),
      /**
       * The social preview for this post instead of the site's card: at least 1200×630, cropped to
       * that (lib/posts.ts postImage, which fails the build on a smaller one)
       */
      image: image().optional(),
      imageAlt: z.string().min(1).optional(),
    }
    const keys = Object.keys(fields)
    // Each unknown key reported by its name (a strict object alone reports them all at once,
    // without one); the strict object is the backstop
    return z.preprocess((data, ctx) => {
      for (const key of Object.keys(new Object(data))) {
        if (!keys.includes(key)) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `not a front matter key; a post has ${keys.join(', ')}. The build stops rather than `
              + 'drop it (a mistyped draft would publish the post).',
          })
        }
      }
      return data
    }, z.strictObject(fields)
      .refine(post => !post.image || post.imageAlt, {
        message: 'what the image shows, for a post with an image',
        path: ['imageAlt'],
      })
      .refine(post => !post.updated || post.updated >= post.date, {
        message: 'not before date',
        path: ['updated'],
      })
      .superRefine((post, ctx) => {
        // A date that didn't pass its own check isn't a Date here
        if (post.draft || !(post.date instanceof Date))
          return
        const latest = Date.now() + DAY_MS
        if (post.date.getTime() > latest) {
          ctx.addIssue({
            code: 'custom',
            path: ['date'],
            message: `${post.date.toISOString().slice(0, 10)} is more than a day ahead, and the site has no `
              + 'scheduling: a post goes live when it merges, under the date it has. Use the day you publish '
              + 'it, or keep the post a draft (draft: true) until then.',
          })
        }
        if (post.updated instanceof Date && post.updated.getTime() > latest) {
          ctx.addIssue({
            code: 'custom',
            path: ['updated'],
            message: `${post.updated.toISOString().slice(0, 10)} is more than a day ahead; use the day of the change.`,
          })
        }
      }))
  },
})

export const collections = { posts }
