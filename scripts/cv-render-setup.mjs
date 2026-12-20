/**
 * What the CV PDF and the social card are rendered with: the pinned image and the Chrome
 * commands that run in it. scripts/cv-render.mjs runs them; scripts/check-cv-artifacts.mjs
 * stamps this file, so a new image or new flags mark the artifacts stale.
 */

/** Microsoft's Playwright image, pinned by tag and digest; only its Chromium is used */
export const IMAGE
  = 'mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199'

/**
 * One shell script inside the container: find the image's Chromium, then the two manual commands
 * of README.md, plus --no-sandbox (Chrome's own sandbox needs namespaces that a container without
 * capabilities can't create).
 */
export const RENDER = `set -e
chrome=$(ls -d /ms-playwright/chromium-*/chrome-linux64/chrome | head -n 1)
"$chrome" --headless --no-sandbox --no-pdf-header-footer --virtual-time-budget=10000 \\
  --print-to-pdf=/out/cv.pdf file:///repo/scripts/cv-print.html
"$chrome" --headless --no-sandbox --window-size=1200,630 --hide-scrollbars --virtual-time-budget=10000 \\
  --screenshot=/out/card.png file:///repo/scripts/og-image.html
`
