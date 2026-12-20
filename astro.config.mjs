import { fileURLToPath } from 'node:url'
import { satteri } from '@astrojs/markdown-satteri'
import { defineConfig } from 'astro/config'

/**
 * src/constants/projects.ts imports a picture for every project (the SPA's cards showed them). No
 * page of this site shows one, but Astro emits every image that's imported: one file per project,
 * about 450 KB in dist/_astro, that nothing links to. In this build each of those imports is an
 * empty string instead, which is also the type the data declares (`image: string`). A page that
 * shows the pictures has to drop this plugin and import them as Astro images.
 */
function withoutProjectImages() {
  // Vite writes ids with forward slashes, on Windows too
  const slashes = file => file.replaceAll('\\', '/')
  const data = slashes(fileURLToPath(new URL('./src/constants/projects.ts', import.meta.url)))
  // One module for all of them, with no file extension: Astro's own image plugin takes every id
  // that ends in one
  const stub = '\0without-project-images'
  return {
    name: 'without-project-images',
    enforce: 'pre',
    resolveId(source, importer) {
      if (importer && slashes(importer.split('?')[0]).toLowerCase() === data.toLowerCase()
        && /\.(?:png|jpe?g|gif|webp|avif|svg)$/i.test(source)) {
        return stub
      }
    },
    load(id) {
      if (id === stub)
        return 'export default \'\''
    },
  }
}

/**
 * CSP: Sätteri, Astro's Markdown processor, writes a table column's alignment (|:--:|, |--:|) as
 * style="text-align: …" on every cell, which style-src blocks. This writes it as a class instead
 * (align-left, align-center, align-right), which site/styles/article.css aligns. Any other style
 * stays, and the guard reports it.
 */
function tableAlignmentAsClass() {
  return {
    name: 'table-alignment-as-class',
    element: {
      filter: ['th', 'td'],
      visit(node, ctx) {
        const style = node.properties?.style
        const align = typeof style === 'string' && /^text-align: (left|center|right);?$/.exec(style.trim())?.[1]
        if (!align)
          return
        const classes = node.properties.className ?? []
        ctx.setProperty(node, 'style', null)
        ctx.setProperty(node, 'className', [
          ...(Array.isArray(classes)
            ? classes
            : [classes]),
          `align-${align}`,
        ])
      },
    },
  }
}

// The site (site/): `npm run build` writes dist/, which deploy/web/Dockerfile serves with nginx.
//
// The Content-Security-Policy (deploy/web/nginx.conf) admits no inline code: no <script> without
// src (JSON-LD data blocks aside), no <style>, no style="" attribute. The settings marked CSP keep
// the build within it; `npm run guard` (scripts/check-inline-code.mjs) checks the output.
// Astro's own `security.csp` stays off: its <meta> policy would apply on top of the header and
// block the scripts Cloudflare injects with the header's nonce.
export default defineConfig({
  site: 'https://hostettler.io',
  srcDir: './site',
  publicDir: './public',
  outDir: './dist',
  // /projects, not /projects/: pages are written as projects.html, and the URLs keep today's shape
  trailingSlash: 'never',
  build: {
    format: 'file',
    // CSP: always a <link> to a file, never an inlined <style>
    inlineStylesheets: 'never',
  },
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({
      hastPlugins: [
        tableAlignmentAsClass(),
      ],
    }),
    // CSP: Prism marks code with classes only (<span class="token keyword">), which the article's
    // stylesheet colours (site/styles/article.css). Shiki, the default, writes style="color:…"
    // on every token, which style-src blocks.
    syntaxHighlight: 'prism',
  },
  vite: {
    plugins: [
      withoutProjectImages(),
    ],
    // src/lib/track.ts reads VITE_TRACK_ENDPOINT, the Dockerfile's build argument; Astro alone
    // would expose only PUBLIC_ variables to the browser and the telemetry would go silent
    envPrefix: ['PUBLIC_', 'VITE_'],
    build: {
      // CSP: no asset inlined as a data: URI (font-src has no data:) and no script inlined
      assetsInlineLimit: 0,
    },
  },
})
