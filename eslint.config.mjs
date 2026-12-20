import antfu from '@antfu/eslint-config'

export default antfu({
  // The posts are prose: neither Prettier nor the code-block rules rewrite or fail what an author
  // wrote. The build still checks their front matter (site/content.config.ts) and the guard their
  // output.
  ignores: ['src/content/posts/**'],
  // The site's .astro files (site/); off by default in antfu's config, which would skip them
  astro: true,
  formatters: {
    /**
     * Format CSS, LESS, SCSS files, also the `<style>` blocks in Vue
     * By default uses Prettier
     */
    css: true,
    /**
     * Format HTML files
     * By default uses Prettier
     */
    html: true,
    /**
     * Format Markdown files
     * Supports Prettier and dprint
     * By default uses Prettier
     */
    markdown: 'prettier',
  },
})
