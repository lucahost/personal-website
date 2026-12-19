/**
 * Link behaviour of every page (bundled into an external file, never inline: see astro.config.mjs).
 * - Records clicks on elements with data-track-event (and data-track-label), as the SPA did.
 * - Fills in the email links: the address is assembled here, so it isn't a plain-text literal in
 *   the HTML for scrapers. The links stay hidden without JavaScript, where they couldn't work.
 * @module site/client/links
 */

import { trackEvent } from '../../src/lib/track'

const EMAIL_USER = 'luca'
const EMAIL_DOMAIN = 'hostettler.io'

for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-email]')) {
  link.href = `mailto:${EMAIL_USER}@${EMAIL_DOMAIN}`
  link.dataset.trackEvent = 'email_click'
  link.hidden = false
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element))
    return
  const target = event.target.closest<HTMLElement>('[data-track-event]')
  const name = target?.dataset.trackEvent
  if (name)
    trackEvent(name, target.dataset.trackLabel)
})
