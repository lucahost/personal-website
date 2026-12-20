---
title: 'Rendering check: everything a post can hold'
description: A test page, never published. It holds every element a post can contain, so the build checks see real article markup.
date: 2026-12-20
updated: 2026-12-21
draft: true
tags: [fixture, markdown]
image: ./card.png
imageAlt: A test card in the site's colours, a yellow dot and grey rows on eggshell
---

This post is a fixture, not writing. It is a draft, so the production build leaves it out: no page, no row, no feed item, no sitemap entry and none of its images. `npm run dev` and `npm run build:drafts` build it, and the checks read its page to see that every element below renders within the Content-Security-Policy. Keep it as it is; it is never published.

## Text

A paragraph with _emphasis_, **strong text**, **_both_**, ~~struck text~~, `inline code`, <kbd>Ctrl</kbd> + <kbd>C</kbd>, a [link to another page](/projects), a [link elsewhere](https://docs.astro.build/) and a bare address, https://hostettler.io. Smart punctuation turns "straight quotes" into curly ones, -- into an en dash and --- into an em dash.

A second paragraph, long enough to wrap a few times, so the measure shows: about sixty-five characters a line in IBM Plex Serif at eighteen pixels, with generous line spacing, so that a long post reads like an essay and not like a dashboard.

### A third-level heading

#### A fourth-level heading

## Lists

- A bullet
- Another bullet, with a nested list:
  - one
  - two
- A last bullet

1. First
2. Second, with a nested list:
   1. nested first
   2. nested second
3. Third

- [x] A done task
- [ ] An open task

## Quote

> A quotation, set off by a rule on its left.
>
> Its second paragraph, with a [link](/about).

## Code

```ts
// A comment, then a function with a template string and a number
export function greet(name: string, limit = 40): string {
  const greeting = `Hello, ${name}!`
  return greeting.length > limit ? greeting.slice(0, limit) : greeting
}
```

```bash
# Build with the drafts, then check the output against the policy
npm run build:drafts && node scripts/check-inline-code.mjs dist-drafts
```

```css
.prose pre {
  background: var(--shell);
  border: 1px solid var(--line);
}
```

```html
<p class="note">A <a href="/writing">link</a> in HTML</p>
```

```json
{ "draft": true, "tags": ["fixture", "markdown"], "minutes": 2 }
```

```diff
- removed line
+ added line
```

```
Plain text without a language: no highlighting, and a line long enough that the block scrolls sideways on a phone instead of breaking the column.
```

## Table

| Font       | Used for |  Weight |
| :--------- | :------: | ------: |
| Plex Sans  | headings |     600 |
| Plex Serif |   body   |     400 |
| Plex Mono  |   code   | 400/600 |

## Image

A Markdown image goes through Astro's assets: it comes out as a WebP file under `/_astro/` with its width and height, and no inline style.

![A test card in the site's colours, a yellow dot and grey rows on eggshell](./card.png)

## Footnotes

A sentence with a footnote.[^first] And another one, with a named note.[^named]

[^first]: The first note.

[^named]: A named note, with a [link](https://www.markdownguide.org/extended-syntax/#footnotes).

---

The end, after a rule.
