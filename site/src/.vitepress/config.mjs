import { defineConfig } from 'vitepress'
import { fileURLToPath } from 'node:url'
import { REPOSITORY } from './site.mjs'
import { block } from './theme/colour.mjs'

export default defineConfig({
  title: 'Lumina Scripts',
  description: 'Scripts and extensions for Lumina Cue, Lumina Visuals and Lumina Live',
  lang: 'en-US',
  outDir: '../../dist/site',
  cleanUrls: false,
  appearance: 'dark',
  metaChunk: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' }]],
  sitemap: { hostname: 'https://scripts.lumina-av.com' },
  // Code in the colours of Lumina's editor, as in the READMEs.
  markdown: {
    config(md) {
      md.renderer.rules.fence = (tokens, i) => `<pre v-pre><code>${block(tokens[i].content, tokens[i].info)}</code></pre>\n`
    }
  },
  vite: {
    define: { __REPOSITORY__: JSON.stringify(REPOSITORY) },
    // Inter, as in the apps and the manual: the files VitePress carries, without the rest of its theme.
    resolve: { alias: { '@fonts': fileURLToPath(new URL('../../../node_modules/vitepress/dist/client/theme-default/styles/fonts.css', import.meta.url)) } }
  },
  // Each script's page has its own words for search engines and for who gets the link.
  transformPageData(page) {
    const s = page.params?.script && JSON.parse(page.params.script)
    if (s) return { title: s.name, description: s.description }
  }
})
