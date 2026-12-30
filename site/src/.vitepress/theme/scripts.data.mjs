import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** What the list shows and searches: not the pages' own texts. */
export default {
  load: () =>
    JSON.parse(readFileSync(fileURLToPath(new URL('../../../../dist/pages.json', import.meta.url)), 'utf8')).map(
      ({ id, name, author, description, for: places, apps, tags, downloads, versions, picture, code }) => ({
        id, name, author, description, for: places, apps, tags, downloads, picture, code, version: versions[0].version, date: versions[0].date
      })
    )
}
