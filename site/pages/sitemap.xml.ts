/**
 * /sitemap.xml: every page of site/pages/ but the 404 page, at its public address (/ for the home
 * page, no .html for the rest, as nginx serves them), then every post with the day of its last
 * change. /writing joins with the first post (until then it's an empty page, kept out of search
 * results). public/robots.txt points search engines here. nginx serves it as text/xml;
 * charset=utf-8 (deploy/web/nginx.conf): the build writes a file, so no header is set here.
 * @module site/pages/sitemap.xml
 */

import { getPosts, isoDay, postPath } from '../lib/posts'
import { SITE } from '../lib/site'
import { escapeXml } from '../lib/xml'

const PAGES = Object.keys(import.meta.glob('./*.astro'))

export async function GET(): Promise<Response> {
  const posts = await getPosts()
  const pages = PAGES
    .map(file => file.replace(/^\.\/(.+)\.astro$/, '$1'))
    .filter(name => name !== '404' && (name !== 'writing' || posts.length > 0))
    .map(name => name === 'index'
      ? '/'
      : `/${name}`)
    .sort()
    .map(path => `  <url><loc>${new URL(path, SITE.url).href}</loc></url>`)
  const postUrls = posts.map(post =>
    `  <url><loc>${escapeXml(new URL(postPath(post), SITE.url).href)}</loc><lastmod>${isoDay(post.data.updated ?? post.data.date)}</lastmod></url>`)
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages,
    ...postUrls,
    '</urlset>',
    '',
  ].join('\n')
  return new Response(xml)
}
