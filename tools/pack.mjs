// Packages of what is new: for each script whose version has no release yet, dist/releases/<id>-<version>/ with the
// .luminascript and record.json, what the index says of it. publish.yml makes a release of each.
//
//   node tools/pack.mjs [--released <file with one release name on a line>]
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { ROOT, MANIFEST, changes, files, ids, json, text } from './lib.mjs'
import { check } from './check.mjs'
import { uses } from './uses.mjs'
import { zip } from './zip.mjs'

export const tag = (id, version) => `${id}-${version}`

export function pack(id, root = ROOT) {
  const dir = join(root, 'scripts', id)
  const m = json(join(dir, 'package', MANIFEST))
  const all = files(join(dir, 'package'))
  const main = (m.main ?? 'main.js').replace(/^\.\//, '')
  // The script first: it is what one looks at.
  all.sort((a, b) => (a.name !== main) - (b.name !== main) || (a.name < b.name ? -1 : 1))
  const data = zip(all.map((f) => ({ name: f.name, data: readFileSync(f.path) })))
  const record = {
    id,
    version: m.version,
    name: m.name,
    author: m.author,
    description: m.description,
    lumina: m.lumina,
    for: [m.for].flat(),
    apps: m.apps,
    tags: m.tags,
    ...(m.homepage && { homepage: m.homepage }),
    uses: uses(all.filter((f) => /\.(js|mjs|cjs|html?|css|svg)$/i.test(f.name)).map((f) => ({ name: f.name, text: text(f.path) }))),
    files: all.filter((f) => f.name !== MANIFEST).map((f) => ({ name: f.name, bytes: f.bytes })),
    changes: changes(text(join(dir, 'CHANGELOG.md')))[m.version],
    file: `${tag(id, m.version)}.luminascript`,
    size: data.length,
    sha256: createHash('sha256').update(data).digest('hex')
  }
  return { record, data }
}

if (process.argv[1] === import.meta.filename) {
  const { values } = parseArgs({ options: { released: { type: 'string' } } })
  const released = new Set(values.released ? text(values.released).split('\n').map((l) => l.trim()).filter(Boolean) : [])
  const to = join(ROOT, 'dist', 'releases')
  rmSync(to, { recursive: true, force: true })
  mkdirSync(to, { recursive: true })
  for (const id of ids()) {
    const { errors } = check(id)
    if (errors.length) throw new Error(`${id}: ${errors.join('; ')}`)
    const { record, data } = pack(id)
    const name = tag(id, record.version)
    if (released.has(name)) continue
    const dir = join(to, name)
    if (existsSync(dir)) throw new Error(`${name} twice`)
    mkdirSync(dir)
    writeFileSync(join(dir, record.file), data)
    writeFileSync(join(dir, 'record.json'), `${JSON.stringify(record, null, 2)}\n`)
    // The release's text: what changed, and the record, which the index is made of.
    writeFileSync(join(dir, 'notes.md'), `${record.changes}\n\n<details><summary>Record</summary>\n\n\`\`\`json\n${JSON.stringify(record)}\n\`\`\`\n</details>\n`)
    console.log(name)
  }
}
