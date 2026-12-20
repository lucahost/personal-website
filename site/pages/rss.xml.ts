/**
 * /rss.xml: the feed of the Writing section (RSS 2.0), newest post first, each with its title,
 * address, date, description and tags. While there is no post, a valid feed without items, so a
 * reader can subscribe already. Every page's <head> links it (layouts/Base.astro). nginx serves
 * it as text/xml (mime.types), with ETag and Last-Modified like any file.
 * @module site/pages/rss.xml
 */

import { WRITING_STANDFIRST } from '../../src/constants/writing'
import { getPosts, postPath } from '../lib/posts'
import { SITE } from '../lib/site'
import { escapeXml } from '../lib/xml'

export async function GET(): Promise<Response> {
  const posts = await getPosts()
  const items = posts.flatMap((post) => {
    const url = new URL(postPath(post), SITE.url).href
    return [
      '    <item>',
      `      <title>${escapeXml(post.data.title)}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
      `      <pubDate>${post.data.date.toUTCString()}</pubDate>`,
      `      <description>${escapeXml(post.data.description)}</description>`,
      ...post.data.tags.map(tag => `      <category>${escapeXml(tag)}</category>`),
      '    </item>',
    ]
  })
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(`${SITE.name} — Writing`)}</title>`,
    `    <link>${new URL('/writing', SITE.url).href}</link>`,
    `    <atom:link href="${new URL('/rss.xml', SITE.url).href}" rel="self" type="application/rss+xml"/>`,
    `    <description>${escapeXml(WRITING_STANDFIRST)}</description>`,
    '    <language>en</language>',
    // The newest post's date, so the feed changes only when a post does
    ...(posts.length > 0
      ? [`    <lastBuildDate>${posts[0].data.date.toUTCString()}</lastBuildDate>`]
      : []),
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n')
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  })
}
