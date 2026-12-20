/**
 * The content collections. `posts`: one Markdown file per post in src/content/posts/, either
 * `<slug>.md` or `<slug>/index.md` with the post's images beside it. The file name is the
 * address: src/content/posts/team-topologies.md is /writing/team-topologies. README.md, "How to
 * publish a post", has the front matter.
 * @module site/content.config
 */

import type { Loader } from 'astro/loaders'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'
import { SHOW_DRAFTS } from './lib/drafts'

/**
 * The glob loader, with the drafts taken out after it ran (unless SHOW_DRAFTS). Taken out of the
 * store, a draft is in no page, feed or sitemap, and its images aren't built either: Astro emits
 * the images of the entries left in the store. This also drops a draft that a drafts build left
 * in Astro's cache.
 */
function withoutDrafts(loader: Loader): Loader {
  return {
    name: loader.name,
    async load(context) {
      await loader.load(context)
      if (SHOW_DRAFTS)
        return
      for (const [id, entry] of context.store.entries()) {
        if (entry.data.draft === true)
          context.store.delete(id)
      }
    },
  }
}

const posts = defineCollection({
  loader: withoutDrafts(glob({
    base: './src/content/posts',
    pattern: ['*.md', '*/index.md'],
  })),
  schema: ({ image }) => z.object({
    title: z.string().min(1),
    /** The line under the title in lists, the meta description and the social preview's text */
    description: z.string().min(1).max(160),
    /** The day it's published; posts are listed newest first */
    date: z.coerce.date(),
    /** The day of the last change worth mentioning */
    updated: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string().min(1)).default([]),
    /**
     * The social preview for this post instead of the site's card: at least 1200×630, cropped to
     * that (lib/posts.ts postImage, which fails the build on a smaller one)
     */
    image: image().optional(),
    imageAlt: z.string().min(1).optional(),
  })
    .refine(post => !post.image || post.imageAlt, {
      message: 'imageAlt: what the image shows, for a post with an image',
      path: ['imageAlt'],
    })
    .refine(post => !post.updated || post.updated >= post.date, {
      message: 'updated: not before date',
      path: ['updated'],
    }),
})

export const collections = { posts }
