/**
 * Copy of the home page (site/pages/index.astro).
 * Kept out of cv.ts on purpose: cv.ts is the source of the CV PDF and the OG image. Nothing here
 * is part of the CV, but the social card (scripts/og-image.html) repeats the lead, so the CV stamp
 * covers this file too: after a change here, run npm run cv:render and npm run cv:stamp.
 * @module constants/home
 */

/** The greeting beside the avatar, then the two sentences of the intro */
export const HOME_INTRO = {
  greeting: 'Hi, I’m Luca.',
  lead: 'Engineering manager at Digitec Galaxus in Zürich. We build the frameworks other teams build on.',
  sub: 'I lead the framework team in logistics and the area’s AI enabling group. On the side I build small things of my own.',
} as const

/** The writing section's text while there are no posts yet */
export const HOME_WRITING_EMPTY = 'I’m starting to write here about architecture, growing engineers and working with AI tools. The first posts are on their way.'
