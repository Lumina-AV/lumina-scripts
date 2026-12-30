// Whether every script here can be published. Nothing of a script is run: it is read, and its code parsed.
//
//   node tools/check.mjs [--root <another checkout>] [--base <a checkout of what is published>] [--by <GitHub name>] [id…]
import vm from 'node:vm'
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { ROOT, MANIFEST, MAX_BYTES, MAX_CODE, MAX_FILES, APPS, PLACES, PICTURE, authors, badName, changes, compare, files, ids, json, text } from './lib.mjs'
import { foreign } from './uses.mjs'

const ID = /^[a-z0-9]+(-[a-z0-9]+)*\.[a-z0-9]+(-[a-z0-9]+)*$/
const VERSION = /^(0|[1-9]\d{0,5})(\.(0|[1-9]\d{0,5})){1,2}$/
const FIELDS = ['id', 'name', 'version', 'author', 'description', 'lumina', 'for', 'apps', 'main', 'tags', 'homepage', 'license']
const BESIDE = ['package', 'README.md', 'CHANGELOG.md', 'authors.txt', 'pictures']

const list = (v) => (Array.isArray(v) ? v : v === undefined ? [] : [v])

/** What a picture's first bytes say it is. */
function kindOf(b) {
  if (b.subarray(0, 8).equals(Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'))) return 'png'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg'
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp'
}

function checkPicture(path, name, wrong) {
  const kind = kindOf(readFileSync(path))
  if (!kind || !name.endsWith(`.${kind}`)) wrong(`${name} is not a picture of the kind its name says (.png, .jpg or .webp)`)
  if (statSync(path).size > 1024 * 1024) wrong(`${name} is larger than 1 MB`)
}

/** Gives { errors, warnings }. `base`: the repository as it is published; `by`: who proposes it. */
export function check(id, { root = ROOT, base, by } = {}) {
  const errors = []
  const warnings = []
  const wrong = (m) => errors.push(m)
  const dir = join(root, 'scripts', id)
  const at = (f) => join(dir, f)
  const done = () => ({ errors, warnings })

  // (Before anything is read: a link could lead anywhere.)
  const everything = files(dir)
  for (const f of everything) if (f.kind !== 'file') wrong(`${f.name} is a link: put the file itself`)
  if (errors.length) return done()

  if (!ID.test(id) || id.length > 80) wrong(`the folder's name is the id, as in "studio-nord.score": small letters, digits and hyphens, with one dot`)
  for (const name of readdirSync(dir)) if (!BESIDE.includes(name) && !PICTURE.test(name)) wrong(`${name}: what goes in the package is in the folder "package"`)
  for (const name of ['package/extension.json', 'README.md', 'CHANGELOG.md', 'authors.txt']) if (!existsSync(at(name))) wrong(`there is no ${name}`)
  if (errors.length) return done()

  // The package's files.
  const packed = files(at('package'))
  const names = new Set()
  for (const f of packed) {
    const bad = badName(f.name)
    if (bad) wrong(`package/${f.name} ${bad}`)
    const low = f.name.toLowerCase()
    if (names.has(low)) wrong(`package/${f.name}: another file has this name but for its capitals`)
    names.add(low)
  }
  if (packed.length > MAX_FILES) wrong(`the package has ${packed.length} files, ${MAX_FILES} at most`)
  const bytes = packed.reduce((n, f) => n + f.bytes, 0)
  if (bytes > MAX_BYTES) wrong(`the package has ${(bytes / 1048576).toFixed(1)} MB, ${MAX_BYTES >> 20} at most`)

  // What it says of itself.
  let m
  try {
    m = JSON.parse(text(at(`package/${MANIFEST}`)))
  } catch (e) {
    wrong(`${MANIFEST}: ${e.message}`)
    return done()
  }
  if (typeof m !== 'object' || m === null || Array.isArray(m)) {
    wrong(`${MANIFEST} is not an object`)
    return done()
  }
  const line = (key, most) => {
    const v = m[key]
    if (typeof v !== 'string' || !v.trim()) return wrong(`${MANIFEST}: "${key}" is missing`)
    if (v !== v.trim() || /[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/.test(v)) wrong(`${MANIFEST}: "${key}" has spaces around it or characters that cannot be seen`)
    if (v.length > most) wrong(`${MANIFEST}: "${key}" has ${v.length} characters, ${most} at most`)
  }
  line('name', 40)
  line('author', 40)
  line('description', 140)
  if (m.id !== id) wrong(`${MANIFEST}: "id" is "${m.id}", the folder "${id}"`)
  for (const key of ['version', 'lumina']) if (typeof m[key] !== 'string' || !VERSION.test(m[key])) wrong(`${MANIFEST}: "${key}" is a version in quotes, as "1.3"`)
  const places = list(m.for)
  if (!places.length || places.some((p) => !PLACES.includes(p)) || new Set(places).size < places.length) wrong(`${MANIFEST}: "for" is "show", "extension", or both in a list`)
  if (!Array.isArray(m.apps) || !m.apps.length || m.apps.some((a) => !APPS.includes(a)) || new Set(m.apps).size < m.apps.length) wrong(`${MANIFEST}: "apps" is a list of "cue", "visuals" and "live"`)
  const known = json(join(ROOT, 'tags.json'))
  if (!Array.isArray(m.tags) || !m.tags.length || m.tags.length > 4 || m.tags.some((t) => !known.includes(t))) wrong(`${MANIFEST}: "tags" has one to four of these: ${known.join(', ')}`)
  if (m.homepage !== undefined && !/^https:\/\/[^\s"'<>]+$/.test(m.homepage)) wrong(`${MANIFEST}: "homepage" begins with https://`)
  if (m.license !== undefined && m.license !== 'MIT') wrong(`${MANIFEST}: "license" is "MIT", as all that is here`)
  for (const key of Object.keys(m)) if (!FIELDS.includes(key)) warnings.push(`${MANIFEST}: Lumina does not know "${key}"`)

  // Its code.
  if (m.main !== undefined && typeof m.main !== 'string') wrong(`${MANIFEST}: "main" is a file's name`)
  const main = String(m.main ?? 'main.js').replace(/^\.\//, '')
  if (!packed.some((f) => f.name === main)) wrong(`there is no package/${main}`)
  const readable = packed.filter((f) => /\.(js|mjs|cjs|html?|css|svg)$/i.test(f.name)).map((f) => ({ name: f.name, text: text(f.path), bytes: f.bytes }))
  for (const f of readable.filter((f) => /\.js$/i.test(f.name))) {
    if (f.bytes > MAX_CODE) wrong(`package/${f.name} is larger than ${MAX_CODE >> 20} MB`)
    try {
      // Parsed, never run. (The first lines can wait: `await` is known there.)
      new vm.Script(`(async () => {${f.text}\n})`, { filename: f.name })
    } catch (e) {
      wrong(`package/${f.name}: ${e.message} (line ${/:(\d+)/.exec(e.stack)?.[1] ?? '?'})`)
    }
  }
  for (const f of foreign(readable)) {
    if (f.sure) wrong(`package/${f.name} loads code from ${f.what}: put it in the package, so that it can be read here`)
    else warnings.push(`package/${f.name} loads ${f.what || 'something'}: look where it comes from`)
  }

  // What is beside it.
  const readme = text(at('README.md'))
  if (readme.trim().length < 40) wrong('README.md says what the script does and how it is used')
  if (/^#\s/m.test(readme.replace(/```[^]*?```/g, ''))) warnings.push('README.md: the page has the name already, begin without a "# " heading')
  for (const x of readme.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)) if (!/^pictures\/[\w-]+\.(png|jpg|webp)$/.test(x[1]) || !existsSync(at(x[1]))) wrong(`README.md: the picture ${x[1]} is not in "pictures"`)
  for (const x of readme.replace(/```[^]*?```|`[^`\n]*`/g, '').matchAll(/(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]*)/g)) if (!/^(https:\/\/|#)/.test(x[1])) wrong(`README.md: the link ${x[1]} leads nowhere on the website, begin it with https://`)
  if (!changes(text(at('CHANGELOG.md')))[m.version]) wrong(`CHANGELOG.md says nothing under "## ${m.version}"`)
  const pictures = readdirSync(dir).filter((n) => PICTURE.test(n))
  if (pictures.length > 1) wrong('there is more than one picture.…')
  for (const n of pictures) checkPicture(at(n), n, wrong)
  for (const f of everything.filter((f) => f.name.startsWith('pictures/'))) {
    if (!/^pictures\/[\w-]+\.(png|jpg|webp)$/.test(f.name)) wrong(`${f.name}: letters, digits and hyphens, and .png, .jpg or .webp`)
    else checkPicture(f.path, f.name, wrong)
  }
  const who = authors(text(at('authors.txt')))
  if (!who.length || who.some((w) => !/^[a-z\d](-?[a-z\d]){0,38}$/i.test(w))) wrong('authors.txt has the GitHub name of each author, one on a line')

  // Against what is published.
  const old = base && join(base, 'scripts', id)
  if (old && existsSync(join(old, 'package', MANIFEST))) {
    const was = json(join(old, 'package', MANIFEST))
    const order = VERSION.test(m.version) ? compare(m.version, was.version) : 1
    const before = files(join(old, 'package'))
    const same = before.length === packed.length && before.every((f, i) => f.name === packed[i].name && readFileSync(f.path).equals(readFileSync(packed[i].path)))
    if (order < 0) wrong(`${m.version} is before ${was.version}, which is published`)
    else if (order === 0 && !same) wrong(`the package changed: it needs a version after ${was.version}`)
  } else if (base && by && !who.some((w) => w.toLowerCase() === by.toLowerCase())) warnings.push(`it is new, and ${by}, who proposes it, is not in its authors.txt`)
  return done()
}

if (process.argv[1] === import.meta.filename) {
  const { values, positionals } = parseArgs({ options: { root: { type: 'string', default: ROOT }, base: { type: 'string' }, by: { type: 'string' } }, allowPositionals: true })
  const github = !!process.env.GITHUB_ACTIONS
  // (A name or a message from a script cannot end the line and give GitHub a command of its own.)
  const safe = (s) => String(s).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
  let failed = 0
  for (const id of positionals.length ? positionals : ids(values.root)) {
    const { errors, warnings } = check(id, values)
    for (const [kind, all] of [['error', errors], ['warning', warnings]]) for (const m of all) console.log(github ? `::${kind}::${safe(`${id}: ${m}`)}` : `${kind}: ${id}: ${m}`)
    if (errors.length) failed++
    else console.log(`${safe(id)}: right${warnings.length ? ', with warnings' : ''}`)
  }
  // Nobody takes another's script away unseen.
  if (values.base) for (const id of ids(values.base)) if (!existsSync(join(values.root, 'scripts', id))) console.log(`${github ? '::warning::' : 'warning: '}${safe(id)} is taken away: those who have it are told only when it is in withdrawn.json`)
  process.exitCode = failed ? 1 : 0
}
