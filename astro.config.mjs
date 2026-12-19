import { defineConfig } from 'astro/config'

// The new site (site/), built next to the SPA until the switch-over: `npm run site:build` writes
// dist-site/, which nothing deploys yet. The production build (`npm run build`, dist/) is the SPA.
//
// The Content-Security-Policy (deploy/web/nginx.conf) admits no inline code: no <script> without
// src (JSON-LD data blocks aside), no <style>, no style="" attribute. The settings marked CSP keep
// the build within it; `npm run site:guard` (scripts/check-inline-code.mjs) checks the output.
// Astro's own `security.csp` stays off: its <meta> policy would apply on top of the header and
// block the scripts Cloudflare injects with the header's nonce.
export default defineConfig({
  site: 'https://hostettler.io',
  srcDir: './site',
  publicDir: './public',
  outDir: './dist-site',
  // /projects, not /projects/: pages are written as projects.html, and the URLs keep today's shape
  trailingSlash: 'never',
  build: {
    format: 'file',
    // CSP: always a <link> to a file, never an inlined <style>
    inlineStylesheets: 'never',
  },
  devToolbar: { enabled: false },
  vite: {
    // src/lib/track.ts reads VITE_TRACK_ENDPOINT, the Dockerfile's build argument; Astro alone
    // would expose only PUBLIC_ variables to the browser and the telemetry would go silent
    envPrefix: ['PUBLIC_', 'VITE_'],
    build: {
      // CSP: no asset inlined as a data: URI (font-src has no data:) and no script inlined
      assetsInlineLimit: 0,
    },
  },
})
