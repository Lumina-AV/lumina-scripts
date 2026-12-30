import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// As text without a "<": VitePress puts these words, which come from anybody, inside a <script> of the page's source, and a "</script>"
// in a description would end it: what follows would be code of this website.
const safe = (script) => JSON.stringify(script).replaceAll('<', '\\u003c')

export default {
  paths: () => JSON.parse(readFileSync(fileURLToPath(new URL('../../../dist/pages.json', import.meta.url)), 'utf8')).map((script) => ({ params: { id: script.id, script: safe(script) } }))
}
