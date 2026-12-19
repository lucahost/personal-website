# 🚀 Personal Website - Luca Hostettler

[![VPS cluster](https://github.com/lucahost/personal-website/actions/workflows/vps.yml/badge.svg)](https://github.com/lucahost/personal-website/actions/workflows/vps.yml)
[![CI](https://github.com/lucahost/personal-website/actions/workflows/ci.yml/badge.svg)](https://github.com/lucahost/personal-website/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.1.1-61DAFB?style=flat-square&logo=react&logoColor=white)](https://reactjs.org/)
[![Material-UI](https://img.shields.io/badge/Material--UI-7.3.1-007FFF?style=flat-square&logo=mui&logoColor=white)](https://mui.com/)
[![Vite](https://img.shields.io/badge/Vite-7.1.3-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)

Modern, responsive personal portfolio website. Features a sleek design, interactive components, and comprehensive project showcase.

**🌐 Live Website:** [hostettler.io](https://hostettler.io)

## ✨ Features

- **🎨 Modern UI/UX**: Material-UI v7 with custom theming and animations
- **📱 Fully Responsive**: Optimized for all devices from mobile to desktop
- **⚡ High Performance**: Lazy loading, code splitting, and optimized bundle size
- **🎮 Easter Egg**: Hidden terminal with Rick Roll surprise
- **🔍 Project Filtering**: Advanced filtering and search capabilities
- **♿ Accessible**: ARIA labels, keyboard navigation, and touch-friendly interactions
- **🌙 Dark Theme**: Beautiful dark mode design
- **📈 Analytics Ready**: Structured for easy integration with tracking tools

## 🛠️ Tech Stack

### **Frontend Framework**

- **React 19.1.1** - Latest React with concurrent features
- **TypeScript 5.9** - Full type safety and developer experience
- **Vite 7.1.3** - Lightning-fast build tool and dev server

### **UI & Styling**

- **Material-UI v7.3.1** - Modern React component library
- **Styled Components** - CSS-in-JS styling solution
- **Material Icons** - Comprehensive icon library
- **Custom Animations** - Smooth transitions and hover effects

### **Development Tools**

- **ESLint 9** - Advanced code linting and quality checks
- **TypeScript ESLint** - Type-aware linting rules
- **React Hooks ESLint** - React-specific linting
- **Browserslist** - Cross-browser compatibility

### **Build & Deployment**

- **GitHub Actions** - Continuous Integration/Deployment
- **Security Auditing** - Automated vulnerability scanning
- **VPS cluster** - k3s + Flux on the Hetzner VPS (see [Deployment](#-deployment))

## 🚢 Deployment

The site runs on the VPS cluster (k3s + Flux, lucahost/vps-gitops "Onboarding v2"). Every push to
`main` runs `.github/workflows/vps.yml`, which calls deploy-actions' `vps-deploy.yml`: it builds the
two components of [`vps.yaml`](vps.yaml), pushes them to the box's registry, publishes the
rendered manifests and moves the tag `live` to them; Flux applies them, and the run waits until
the pods are Ready. Rollback: revert the commit (its merge deploys the previous state).

| Component | Image                                                                                               | What it does                                                                                                                                                                                            |
| --------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `web`     | [`deploy/web/Dockerfile`](deploy/web/Dockerfile): the Vite build on nginx-unprivileged              | Serves the files as host nginx served `/var/www/hostettler.io`: `try_files $uri $uri/ /index.html`, the host's own `mime.types`, the Content-Security-Policy (see below); no caching or gzip of its own |
| `track`   | [`scripts/track-proxy/Dockerfile`](scripts/track-proxy/Dockerfile): `server.mjs` on distroless Node | The terminal easter egg's telemetry proxy, OTLP/gRPC to SigNoz                                                                                                                                          |

Host nginx keeps the site itself (`tenants/personal-website.yaml` in lucahost/vps-gitops renders
it): TLS, the Cloudflare gate, the shared security headers (HSTS, X-Frame-Options, nosniff,
Referrer-Policy), gzip, the logs, `/` → `web` and `= /track` → `track`. The telemetry endpoint
baked into the build is `https://hostettler.io/track` (`VITE_TRACK_ENDPOINT`, a build argument of
`deploy/web/Dockerfile`).

The **Content-Security-Policy** comes from `web` itself (`deploy/web/nginx.conf`), because only this
repository knows what the build loads: scripts from `'self'` only, plus a nonce fresh per response
that Cloudflare copies onto the scripts it injects (bot detection, Web Analytics); styles from `'self'`, Google Fonts
and styled-components' runtime `<style>` element (admitted by the hash of the empty string, since it
fills that element through CSSOM, which CSP doesn't govern; no `'unsafe-inline'`); fonts from
`fonts.gstatic.com`; images from `'self'` and `data:` (Vite inlines small images); `connect-src`
`'self'` and `https://hostettler.io/track`; no plugins, no `<base>`, no framing. A new external
resource, an inline `<script>`/`<style>` in `index.html` or a new beacon target needs a matching
change there, or the browser blocks it.

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** (v8 or higher)

### Installation

```bash
# Clone the repository
git clone https://github.com/lucahost/personal-website.git
cd personal-website

# Install dependencies
npm install

# Start development server
npm start
```

The application will be available at `http://localhost:5173`

### Available Scripts

```bash
# Development server with hot reload
npm start

# Build for production
npm run build

# Run ESLint code quality checks
npm run lint

# Preview production build locally
npm run preview

# Verify CV PDF / OG image are in sync with their sources (runs in CI)
npm run cv:check

# Refresh the artifact stamp after re-rendering the CV PDF / OG image
npm run cv:stamp
```

The new Astro site (`site/`) is built next to the SPA until the switch-over; nothing deploys it yet.
Its scripts run Astro with its telemetry off (`scripts/astro.mjs`):

```bash
# Development server for the new site
npm run site:dev

# Type-check (astro check) and build the new site into dist-site/
npm run site:build

# Serve dist-site/ locally
npm run site:preview

# Test the inline-code guard, then run it over dist-site/ (runs in CI): it fails on anything the
# Content-Security-Policy would block, such as inline scripts or styles, or fonts from elsewhere
npm run site:guard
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
src/
├── components/           # React components
│   ├── home/            # Homepage components
│   ├── project/         # Project showcase components
│   ├── ui/              # Reusable UI components
│   └── ErrorBoundary.tsx
├── hooks/               # Custom React hooks
│   ├── useProjects.ts
│   ├── useLocalStorage.ts
│   └── useHover.ts
├── types/               # TypeScript type definitions
│   ├── project.ts
│   └── index.ts
├── constants/           # App constants and data
│   └── projects.ts
├── common/             # Shared assets and utilities
│   └── img/
├── theme.ts            # Material-UI theme configuration
└── App.tsx             # Root application component
```

---

**Built with ❤️ by [Luca Hostettler](https://github.com/lucahost)**
