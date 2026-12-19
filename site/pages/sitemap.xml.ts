/**
 * /sitemap.xml: every page of site/pages/ but the 404 page, at its public address (/ for the home
 * page, no .html for the rest, as nginx serves them). public/robots.txt points search engines here.
 * Pages in subfolders (the posts of the Writing step) need adding when they come.
 * @module site/pages/sitemap.xml
 */

import { SITE } from '../lib/site'

const PAGES = Object.keys(import.meta.glob('./*.astro'))

export function GET(): Response {
  const urls = PAGES
    .map(file => file.replace(/^\.\/(.+)\.astro$/, '$1'))
    .filter(name => name !== '404')
    .map(name => name === 'index'
      ? '/'
      : `/${name}`)
    .sort()
    .map(path => `  <url><loc>${new URL(path, SITE.url).href}</loc></url>`)
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
