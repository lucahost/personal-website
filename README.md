# 🚀 Personal Website - Luca Hostettler

[![VPS cluster](https://github.com/lucahost/personal-website/actions/workflows/vps.yml/badge.svg)](https://github.com/lucahost/personal-website/actions/workflows/vps.yml)
[![CI](https://github.com/lucahost/personal-website/actions/workflows/ci.yml/badge.svg)](https://github.com/lucahost/personal-website/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Astro](https://img.shields.io/badge/Astro-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build/)

Personal website: static pages built with Astro, served by nginx, with a little JavaScript for the
terminal prompt and the projects filter.

**🌐 Live Website:** [hostettler.io](https://hostettler.io)

## ✨ Features

- **Static pages**: Home, About (the CV), Projects, Writing and a 404 page, each a plain HTML file
  with its own title, description and social preview (and, but for the 404 page, a canonical URL);
  a sitemap and `robots.txt`
- **✍️ Writing**: posts in plain Markdown (`src/content/posts/`, see
  [How to publish a post](#-how-to-publish-a-post)), listed at `/writing` and, the three
  newest, on the home page, with an RSS feed at `/rss.xml`. The first post turns the section on:
  the nav's Writing item, the feed link in every page's head and in the footer, and `/writing` in
  search results and the sitemap. Until then `/writing` says the first posts are on their way
- **Little JavaScript**: two small bundled scripts, for the projects filter and the terminal
  prompt. Without JavaScript the filter and the prompt stay hidden and every project shows
- **🎮 Easter Egg**: a terminal prompt at the end of the home page (try `help`)
- **Strict Content-Security-Policy**: no inline script or style anywhere, fonts self-hosted;
  `npm run guard` fails the build on what the policy would block in the built HTML and CSS
- **📈 First-party telemetry**: CV downloads, link clicks and terminal commands go to a small
  rate-limited proxy (`scripts/track-proxy`), nothing else

## 🛠️ Tech Stack

- **Astro 7** (static output) and **TypeScript**, plain CSS, IBM Plex Sans, Mono and Serif (the
  posts only) self-hosted through `@fontsource`
- **Markdown** for the posts: an Astro content collection (`site/content.config.ts`), rendered by
  Astro's Sätteri with Prism highlighting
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
  no `'unsafe-inline'`. That is why the code in a post is highlighted with Prism's classes (Astro's
  default, Shiki, writes inline styles) and why a table column's alignment becomes a class
  (`astro.config.mjs`).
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
# Development server with hot reload
npm run dev

# Type-check (astro check) and build the site into dist/
npm run build

# Serve dist/ locally
npm run preview

# Build the site with the posts marked draft into dist-drafts/, then serve it (production never
# builds them; `npm run dev` shows them too)
npm run build:drafts
npm run preview:drafts

# Type-check src/ (the data and the shared code)
npm run typecheck

# Run ESLint code quality checks
npm run lint

# Test the rules on the posts: each case (an unknown front matter key, a date that isn't a real
# day or is ahead, a file name that isn't an address) through astro sync (runs in CI)
npm run test:posts

# Test the inline-code guard, then run it over dist/ (runs in CI): it fails on what the
# Content-Security-Policy would block in the HTML and CSS, such as inline scripts or styles, or
# images and fonts from elsewhere (it does not scan the .js or .svg files)
npm run guard

# Verify CV PDF / OG image are in sync with their sources (runs in CI)
npm run cv:check

# Refresh the artifact stamp after re-rendering the CV PDF / OG image
npm run cv:stamp
```

## 📝 How to publish a post

1. **The file:** `src/content/posts/<name>.md`, or `src/content/posts/<name>/index.md` with the
   post's images beside it. The name is the address (`src/content/posts/my-post.md` is
   `/writing/my-post`), so it holds only lowercase letters, digits and hyphens: the build fails on
   any other name (`My Post.md`, `v1.2.md`) and on a Markdown file it wouldn't read (a `.MD`, a
   `.mdx`, a file in a subfolder) rather than change the address or skip the post.
2. **The front matter:** the build checks it, drafts included, and fails `npm run build` (and so
   CI) with a message on:
   - a key it doesn't know, so a typo such as `darft: true` can't publish a draft;
   - a missing title, or a description over 160 characters;
   - a date that isn't a real day written as `YYYY-MM-DD`;
   - a date more than a day ahead in a post that isn't a draft. The site has no scheduling: a post
     goes live when it merges, under the date it has. Use the day you publish it, or keep the post
     a draft until then;
   - an image under 1200×630, in any build that includes the post.

   ```yaml
   ---
   title: The post's title
   description: One or two sentences for the lists, the feed and the LinkedIn preview (at most 160 characters)
   date: 2027-01-14 # the day it's published, YYYY-MM-DD; the lists go newest first
   updated: 2027-01-20 # optional: the day of a later change worth mentioning
   tags: [architecture] # optional: the feed's categories and article:tag
   image: ./card.png # optional: the social preview instead of the site's card, at least 1200×630
   imageAlt: What the card shows # required with an image
   draft: true # optional: true keeps the post out of the site until you remove it
   ---
   ```

3. **The body:** plain Markdown, headings from `##` down (the title is the page's heading), lists,
   quotes, tables, footnotes, images beside the file (`![What it shows](./diagram.png)`) and fenced
   code with its language (` ```ts `) for the highlighting. No HTML with a `style` attribute or a
   script: the guard in CI fails on what the Content-Security-Policy would block.
   [`src/content/posts/rendering-check/index.md`](src/content/posts/rendering-check/index.md) shows
   every element; it is a draft that is never published, kept for the checks.
4. **Preview:** `npm run dev` and open `http://localhost:4321/writing/<slug>`: drafts show there,
   marked as drafts. `npm run build:drafts && npm run preview:drafts` shows the built site with the
   drafts (`http://localhost:4321/writing/<slug>`); `npm run build && npm run preview` shows it as
   it will deploy, without them.
5. **Publish:** remove `draft: true`, open a pull request and merge it once CI is green. The merge
   deploys the site, and the post shows on `/writing`, on the home page (the three newest), in
   `/rss.xml` and in the sitemap; the first post also turns on the rest of the section (see
   [Features](#-features)). Before
   sharing it on LinkedIn, paste the address into LinkedIn's Post Inspector, which shows the preview
   and refreshes LinkedIn's copy of it.

ESLint, and so its Prettier formatting, leaves `src/content/posts/` alone: a post stays as written.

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
├── pages/               # One file per page (writing/[slug].astro: a post), sitemap.xml.ts, rss.xml.ts
├── layouts/Base.astro   # The <head> and the frame of every page
├── components/          # Header, footer, project and post rows, contact links, terminal
├── client/              # The bundled browser scripts (filter, terminal, links)
├── lib/                 # Helpers the pages use (site constants, periods, projects, posts, drafts)
├── styles/              # tokens.css, site.css, and article.css (a post's page only)
└── content.config.ts    # The posts collection: its front matter, drafts left out
src/
├── constants/           # The content: cv.ts (CV, also the PDF), home.ts, projects.ts, writing.ts
├── content/posts/       # The posts, one Markdown file each (see How to publish a post)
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
