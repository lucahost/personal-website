# 🚀 Personal Website - Luca Hostettler

[![VPS cluster](https://github.com/lucahost/personal-website/actions/workflows/vps.yml/badge.svg)](https://github.com/lucahost/personal-website/actions/workflows/vps.yml)
[![CI](https://github.com/lucahost/personal-website/actions/workflows/ci.yml/badge.svg)](https://github.com/lucahost/personal-website/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Astro](https://img.shields.io/badge/Astro-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build/)

Personal website: static pages built with Astro, served by nginx, with a little JavaScript for the
terminal prompt and the projects filter.

**🌐 Live Website:** [hostettler.io](https://hostettler.io)

## ✨ Features

- **Static pages**: Home, About (the CV), Projects and a 404 page, each a plain HTML file with its
  own title, description and social preview (and, but for the 404 page, a canonical URL); a
  sitemap and `robots.txt`
- **Little JavaScript**: two small bundled scripts, for the projects filter and the terminal
  prompt. Without JavaScript the filter and the prompt stay hidden and every project shows
- **🎮 Easter Egg**: a terminal prompt at the end of the home page (try `help`)
- **Strict Content-Security-Policy**: no inline script or style anywhere, fonts self-hosted;
  `npm run guard` fails the build on what the policy would block in the built HTML and CSS
- **📈 First-party telemetry**: CV downloads, link clicks and terminal commands go to a small
  rate-limited proxy (`scripts/track-proxy`), nothing else

## 🛠️ Tech Stack

- **Astro 7** (static output) and **TypeScript**, plain CSS, IBM Plex Sans and Mono self-hosted
  through `@fontsource`
- **ESLint** (`@antfu/eslint-config`, with Astro and the HTML/CSS/Markdown formatters),
  `astro check` and `tsc` for type checking
- **GitHub Actions** for CI, the security audit and the deploy to the VPS cluster (k3s + Flux on the
  Hetzner VPS, see [Deployment](#-deployment))

## 🚢 Deployment

The site runs on the VPS cluster (k3s + Flux, lucahost/vps-gitops "Onboarding v2"). Every push to
`main` runs `.github/workflows/vps.yml`, which calls deploy-actions' `vps-deploy.yml`: it builds the
two components of [`vps.yaml`](vps.yaml), pushes them to the box's registry, publishes the
rendered manifests and moves the tag `live` to them; Flux applies them, and the run waits until
the pods are Ready. Rollback: revert the commit (its merge deploys the previous state).

| Component | Image                                                                                               | What it does                                                                                                                                                                                                                                                                                                   |
| --------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `web`     | [`deploy/web/Dockerfile`](deploy/web/Dockerfile): the Astro build on nginx-unprivileged             | Serves `dist/`: a page by its address without `.html` (`/about` is `about.html`), the 404 page with status 404, no 304 for any page and `Cache-Control: no-cache` on them, `/_astro/` (hashed names) cached for good, the host's own `mime.types`, the Content-Security-Policy (see below); no gzip of its own |
| `track`   | [`scripts/track-proxy/Dockerfile`](scripts/track-proxy/Dockerfile): `server.mjs` on distroless Node | The telemetry proxy, OTLP/gRPC to SigNoz                                                                                                                                                                                                                                                                       |

Host nginx keeps the site itself (`tenants/personal-website.yaml` in lucahost/vps-gitops renders
it): TLS, the Cloudflare gate, the shared security headers (HSTS, X-Frame-Options, nosniff,
Referrer-Policy), gzip, the logs, `/` → `web` and `= /track` → `track`. The telemetry endpoint
baked into the build is `https://hostettler.io/track` (`VITE_TRACK_ENDPOINT`, a build argument of
`deploy/web/Dockerfile`).

The **Content-Security-Policy** comes from `web` itself (`deploy/web/nginx.conf`), because only this
repository knows what the build loads:

- **Scripts:** from `'self'` only, plus a nonce fresh per response that Cloudflare copies onto the
  scripts it injects (bot detection, Web Analytics). That nonce is why no page is ever answered with
  a 304.
- **Styles and fonts:** from `'self'` only (the bundled stylesheet and the self-hosted IBM Plex);
  no `'unsafe-inline'`.
- **Images:** from `'self'` and `data:`.
- **`connect-src`:** `'self'` and `https://hostettler.io/track`.
- **Nothing else:** no plugins, no `<base>`, no framing.

A new external resource, an inline `<script>`/`<style>` or a new beacon target needs a matching
change there, or the browser blocks it. `npm run guard` (`scripts/check-inline-code.mjs`) reads the
policy from that file and fails CI and the image build on what it would block in the built HTML
and CSS: inline code, and scripts, styles, fonts, images, media, frames, form targets and pings
from elsewhere (`<object>` and `<embed>` at all), and a page not named `.html` (an `.htm`). It does
not scan the `.js` or `.svg` files, and it counts an absolute `https://hostettler.io/…` URL as
another origin: the site is served on `www.hostettler.io` too, where the browser would block it.

## 🚀 Getting Started

### Prerequisites

- **Node.js** 26 (as CI and the Dockerfile)
- **npm**

### Installation

```bash
# Clone the repository
git clone https://github.com/lucahost/personal-website.git
cd personal-website

# Install dependencies
npm ci

# Start the development server
npm run dev
```

The site will be available at `http://localhost:4321`.

### Available Scripts

The Astro scripts run Astro with its telemetry off (`scripts/astro.mjs`).

```bash
# Development server with hot reload (npm start does the same)
npm run dev

# Type-check (astro check) and build the site into dist/
npm run build

# Serve dist/ locally
npm run preview

# Type-check src/ (the data and the shared code)
npm run typecheck

# Run ESLint code quality checks
npm run lint

# Test the inline-code guard, then run it over dist/ (runs in CI): it fails on what the
# Content-Security-Policy would block in the HTML and CSS, such as inline scripts or styles, or
# images and fonts from elsewhere (it does not scan the .js or .svg files)
npm run guard

# Verify CV PDF / OG image are in sync with their sources (runs in CI)
npm run cv:check

# Refresh the artifact stamp after re-rendering the CV PDF / OG image
npm run cv:stamp
```

## 📄 CV artifacts (PDF & OG image)

Two committed artifacts are **derived** from the CV content and rendered manually:

| Artifact                                     | Template                | Rendered with                             |
| -------------------------------------------- | ----------------------- | ----------------------------------------- |
| `public/static/media/luca-hostettler-cv.pdf` | `scripts/cv-print.html` | headless Chrome `--print-to-pdf`          |
| `public/og-image.png`                        | `scripts/og-image.html` | headless Chrome `--screenshot` (1200×630) |

The **source of truth** for all CV content is `src/constants/cv.ts` — the live site renders it
directly. The two templates mirror that content by hand, so whenever `cv.ts` (or a template)
changes, both artifacts must be re-rendered.

CI enforces this: the **CV artifact freshness** step (`npm run cv:check`,
`scripts/check-cv-artifacts.mjs`) hashes the three source files and fails if any changed
since the stamp (`scripts/cv-artifacts.stamp.json`) was last refreshed.

### Re-rendering

From the repo root (PowerShell; the templates load IBM Plex from Google Fonts, so be online —
`--virtual-time-budget` gives the fonts time to load):

```powershell
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"

& $chrome --headless --no-pdf-header-footer --virtual-time-budget=10000 `
  --print-to-pdf="$PWD\public\static\media\luca-hostettler-cv.pdf" "$PWD\scripts\cv-print.html"

& $chrome --headless --window-size=1200,630 --hide-scrollbars --virtual-time-budget=10000 `
  --screenshot="$PWD\public\og-image.png" "$PWD\scripts\og-image.html"
```

Then eyeball both outputs (A4 page breaks in the PDF; layout of the OG card), refresh the
stamp, and commit everything together:

```bash
npm run cv:stamp
git add public/static/media/luca-hostettler-cv.pdf public/og-image.png scripts/cv-artifacts.stamp.json
```

> **Note:** social networks cache OG images aggressively — after deploying a new
> `og-image.png`, re-scrape with the platform's debugger (e.g. LinkedIn Post Inspector)
> if the preview matters right away.

## 🏗️ Project Structure

```text
site/                    # The site (astro.config.mjs: srcDir)
├── pages/               # One file per page, plus sitemap.xml.ts
├── layouts/Base.astro   # The <head> and the frame of every page
├── components/          # Header, footer, project rows, contact links, terminal
├── client/              # The bundled browser scripts (filter, terminal, links)
├── lib/                 # Helpers the pages use (site constants, periods, projects)
└── styles/              # tokens.css and site.css
src/
├── constants/           # The content: cv.ts (CV, also the PDF), home.ts, projects.ts
├── lib/                 # terminal.ts (the prompt's commands), track.ts (telemetry)
├── types/               # TypeScript types of the content
└── common/img/          # The avatar and the project pictures
public/                  # Copied as is: favicon, icons, PDFs, og-image.png, robots.txt
scripts/                 # astro.mjs, the inline-code guard and its tests, the CV artifact check
                         # and templates, the telemetry proxy
deploy/web/              # Dockerfile, nginx.conf and mime.types of the `web` component
```

---

**Built with ❤️ by [Luca Hostettler](https://github.com/lucahost)**
