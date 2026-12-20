/**
 * The posts of the Writing section (the `posts` collection, site/content.config.ts), as the pages,
 * the feed and the sitemap read them.
 * @module site/lib/posts
 */

import type { CollectionEntry } from 'astro:content'
import type { SocialImage } from './site'
import { getImage } from 'astro:assets'
import { getCollection } from 'astro:content'
import { SITE, SITE_CARD } from './site'

export type Post = CollectionEntry<'posts'>

/**
 * Every post that's built, newest first. Drafts are in the collection only in `npm run dev` and
 * `npm run build:drafts` (site/lib/drafts.ts), so the pages need no filter of their own.
 */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts')
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id))
}

/**
 * Whether there is a post to read: the Writing item of the menu, the footer's feed link, the feed
 * link in every page's head, and /writing's place in search results and the sitemap wait for it
 */
export async function hasPosts(): Promise<boolean> {
  return (await getCollection('posts')).length > 0
}

/** A post's address: /writing/<file name> */
export function postPath(post: Post): string {
  return `/writing/${post.id}`
}

// The dates of the front matter are days (2027-01-14), which the schema reads as midnight UTC
const DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

/** 14 January 2027, as a post's page writes its dates */
export function formatDay(date: Date): string {
  return DAY.format(date)
}

/** Jan 2027, as the rows write a post's date */
export function formatMonth(date: Date): string {
  return MONTH.format(date)
}

/** 2027-01-14, for <time datetime> */
export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Reading time in whole minutes, at about 220 words a minute (code and all) */
export function readingMinutes(markdown: string | undefined): number {
  const words = (markdown ?? '').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

/**
 * A post's social preview: its `image`, cropped to 1200×630 and written as a JPEG (LinkedIn takes
 * no WebP), or else the site's card.
 */
export async function postImage(post: Post): Promise<SocialImage> {
  const { image, imageAlt } = post.data
  if (!image)
    return SITE_CARD
  // Checked here, not in the schema: the schema runs before Astro has read the image
  if (image.width < 1200 || image.height < 630)
    throw new Error(`${post.filePath}: image is ${image.width}×${image.height}; a social preview needs at least 1200×630 pixels`)
  const card = await getImage({
    src: image,
    width: 1200,
    height: 630,
    fit: 'cover',
    format: 'jpg',
    quality: 85,
  })
  return {
    url: new URL(card.src, SITE.url).href,
    width: Number(card.attributes.width ?? 1200),
    height: Number(card.attributes.height ?? 630),
    alt: imageAlt ?? '',
  }
}

/** schema.org BlogPosting, the structured data of a post's page */
export function blogPostingJsonLd(post: Post, image: SocialImage): Record<string, unknown> {
  const url = new URL(postPath(post), SITE.url).href
  const { title, description, date, updated, tags } = post.data
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    'headline': title,
    'description': description,
    'datePublished': date.toISOString(),
    'dateModified': (updated ?? date).toISOString(),
    'author': { '@type': 'Person', 'name': SITE.name, 'url': SITE.url },
    'image': image.url,
    'url': url,
    'mainEntityOfPage': url,
    'inLanguage': 'en',
    ...(tags.length > 0 && {
      keywords: tags.join(', '),
    }),
  }
}
