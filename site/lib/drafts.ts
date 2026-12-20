/**
 * Whether the posts marked `draft: true` are built. scripts/astro.mjs sets WRITING_DRAFTS for
 * `npm run dev` and `npm run build:drafts` (the checks, and a draft's local preview), and clears
 * it for every other run. So the production build (`npm run build`: CI, the Dockerfile) has no
 * draft in any page, the feed, the sitemap or a file of dist/.
 * @module site/lib/drafts
 */

import process from 'node:process'

export const SHOW_DRAFTS = process.env.WRITING_DRAFTS === '1'
