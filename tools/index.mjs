// index.json, which Lumina and the website read, and what the website's pages are made of.
//
//   node tools/index.mjs --releases <file>    from GitHub's list of releases (gh api --paginate --slurp)
//   node tools/index.mjs                      from dist/releases, to try the website here
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { block } from '../site/src/.vitepress/theme/colour.mjs'
import { ROOT, MANIFEST, PICTURE, compare, authors, ids, json, text } from './lib.mjs'

/** The releases as records, with where each is, when it came and how often it was downloaded. */
export function fromGitHub(releases) {
  return releases.flat().filter((r) => !r.draft && !r.prerelease).flatMap((r) => {
    // The last one: what changed comes before it, and an author writes that.
    const found = [...(r.body ?? '').replaceAll('\r\n', '\n').matchAll(/```json\n([^\n]+)\n```/g)].at(-1)
    if (!found) return []
    const record = JSON.parse(found[1])
    if (r.tag_name !== `${record.id}-${record.version}`) throw new Error(`${r.tag_name} says that it is ${record.id} ${record.version}`)
    const asset = r.assets.find((a) => a.name === record.file)
    if (!asset) throw new Error(`${r.tag_name} has no ${record.file}`)
    if (asset.size !== record.size || (asset.digest && asset.digest !== `sha256:${record.sha256}`)) throw new Error(`${r.tag_name}: the file is not the one that was published`)
    return [{ ...record, date: r.published_at.slice(0, 10), url: asset.browser_download_url, downloads: asset.download_count }]
  })
}

/** A script's picture as Lumina shows it: on this website, and which one it is. */
export function pictureOf(id, root = ROOT) {
  const dir = join(root, 'scripts', id)
  const name = readdirSync(dir).find((n) => PICTURE.test(n))
  if (!name) return
  const data = readFileSync(join(dir, name))
  return { url: `/files/${id}/${name}`, size: data.length, sha256: createHash('sha256').update(data).digest('hex') }
}

/** What Lumina reads. The newest version first; a version that needs a newer Lumina is stepped over by an older one. */
export function index(records, withdrawn, present, picture = () => undefined) {
  const gone = new Map(withdrawn.map((w) => [w.id, w]))
  const by = Map.groupBy(records.filter((r) => present.has(r.id) && !gone.has(r.id)), (r) => r.id)
  const scripts = [...by.values()].map((all) => {
    all.sort((a, b) => compare(b.version, a.version))
    const { id, name, author, description, for: places, apps, tags, homepage } = all[0]
    return {
      id, name, author, description, for: places, apps, tags, ...(homepage && { homepage }), ...(picture(id) && { picture: picture(id) }),
      downloads: all.reduce((n, r) => n + (r.downloads ?? 0), 0),
      versions: all.map(({ version, lumina, date, changes, uses, files, url, size, sha256 }) => ({ version, lumina, date, changes, uses, files, url, size, sha256 }))
    }
  })
  scripts.sort((a, b) => (a.id < b.id ? -1 : 1))
  return { format: 1, scripts, withdrawn: withdrawn.map(({ id, reason, date }) => ({ id, reason, date })) }
}

/** The first lines of a script that do something: its picture, when it has none. */
export function firstLines(code) {
  return code.replace(/\/\*[^]*?\*\//g, '').split('\n').filter((l) => l.trim() && !l.trim().startsWith('//')).slice(0, 6).map((l) => l.slice(0, 40))
}

if (process.argv[1] === import.meta.filename) {
  const { values } = parseArgs({ options: { releases: { type: 'string' } } })
  const local = join(ROOT, 'dist', 'releases')
  const records = values.releases
    ? fromGitHub(json(values.releases))
    : readdirSync(local).map((d) => ({ ...json(join(local, d, 'record.json')), date: new Date().toISOString().slice(0, 10), downloads: 0 })).map((r) => ({ ...r, url: `/files/${r.file}` }))
  const all = index(records, json(join(ROOT, 'withdrawn.json')), new Set(ids()), pictureOf)

  const open = join(ROOT, 'site', 'src', 'public')
  const pictures = join(open, 'files')
  rmSync(pictures, { recursive: true, force: true })
  mkdirSync(pictures, { recursive: true })
  writeFileSync(join(open, 'index.json'), JSON.stringify(all))
  if (!values.releases) for (const r of records) cpSync(join(local, `${r.id}-${r.version}`, r.file), join(pictures, r.file))

  // The pages. A README comes from anybody: no HTML of its own, no attributes, and pictures of its folder alone.
  const { createMarkdownRenderer } = await import('vitepress')
  const md = await createMarkdownRenderer(join(ROOT, 'site', 'src'), { html: false, attrs: { disable: true }, linkify: false, anchor: { permalink: false } })
  md.disable('snippet') // (It would put a file of this computer in the page.)
  md.renderer.rules.fence = (tokens, i) => `<pre><code>${block(tokens[i].content, tokens[i].info)}</code></pre>\n`
  const image = md.renderer.rules.image
  const pages = []
  for (const s of all.scripts) {
    const dir = join(ROOT, 'scripts', s.id)
    const m = json(join(dir, 'package', MANIFEST))
    const picture = readdirSync(dir).find((n) => PICTURE.test(n))
    if (picture || existsSync(join(dir, 'pictures'))) mkdirSync(join(pictures, s.id), { recursive: true })
    if (picture) cpSync(join(dir, picture), join(pictures, s.id, picture))
    if (existsSync(join(dir, 'pictures'))) cpSync(join(dir, 'pictures'), join(pictures, s.id, 'pictures'), { recursive: true })
    md.renderer.rules.image = (tokens, i, ...rest) => {
      const src = tokens[i].attrGet('src') ?? ''
      if (!/^(\.\/)?pictures\/[\w-]+\.(png|jpg|webp)$/.test(src)) return ''
      tokens[i].attrSet('src', `/files/${s.id}/${src.replace('./', '')}`)
      return image ? image(tokens, i, ...rest) : md.renderer.renderToken(tokens, i, rest[0])
    }
    pages.push({
      ...s,
      picture: picture ? `/files/${s.id}/${picture}` : null,
      code: picture ? [] : firstLines(text(join(dir, 'package', (m.main ?? 'main.js').replace(/^\.\//, '')))),
      github: authors(text(join(dir, 'authors.txt')))[0],
      readme: md.render(text(join(dir, 'README.md')), { path: 'README.md', relativePath: 'README.md', cleanUrls: false })
    })
  }
  mkdirSync(join(ROOT, 'dist'), { recursive: true })
  writeFileSync(join(ROOT, 'dist', 'pages.json'), JSON.stringify(pages))
  console.log(`${pages.length} scripts, ${records.length} versions`)
}
