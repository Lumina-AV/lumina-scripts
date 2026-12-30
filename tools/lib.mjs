// What the tools share: how a script lies in this repository, and what a package may be. The rules of a package are those of
// Lumina's engine (packages.rs), so that what passes here can be imported there.
import { lstatSync, readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const MANIFEST = 'extension.json'
export const MAX_FILES = 500
export const MAX_CODE = 4 * 1024 * 1024
/** Less than the 200 MB that Lumina takes: these are kept here for ever. */
export const MAX_BYTES = 20 * 1024 * 1024
export const APPS = ['cue', 'visuals', 'live']
export const PLACES = ['show', 'extension']
export const PICTURE = /^picture\.(png|jpg|webp)$/

export const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
export const text = (file) => readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n')

/** Every script's folder name, its id. */
export function ids(root = ROOT) {
  const dir = join(root, 'scripts')
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort()
}

/** The files of a folder, links as what they are: [{ name, path, bytes, kind }]. */
export function files(dir, prefix = '') {
  const all = []
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name)
    const s = lstatSync(path)
    if (s.isDirectory()) all.push(...files(path, `${prefix}${name}/`))
    else all.push({ name: prefix + name, path, bytes: s.size, kind: s.isFile() ? 'file' : 'other' })
  }
  return all
}

/** Why a name cannot be in a package, or nothing (`inside` in packages.rs). */
export function badName(name) {
  const parts = name.split('/')
  if (parts.length > 16) return 'is in too many folders'
  for (const part of parts) {
    const stem = part.split('.')[0].toUpperCase()
    if (part.startsWith('.') || ['Thumbs.db', 'desktop.ini', '__MACOSX'].includes(part)) return 'is a hidden or a system file: Lumina leaves it out'
    if (!part || /[. ]$/.test(part) || Buffer.byteLength(part) > 200 || /[\u0000-\u001f\u007f-\u009f:*?"<>|\\]/.test(part) || /^(CON|PRN|AUX|NUL|(COM|LPT)\d)$/.test(stem)) return 'has a name that not every system can have'
  }
}

/** 1.10 is after 1.9: number by number. */
export function compare(a, b) {
  const [x, y] = [a, b].map((v) => String(v).split('.').map(Number))
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d) return Math.sign(d)
  }
  return 0
}

/** CHANGELOG.md: what is under "## 1.3", as { "1.3": "…" }. */
export function changes(md) {
  const all = {}
  let at = null
  for (const line of md.split('\n')) {
    const head = /^##\s+v?(\d+(?:\.\d+)*)\s*$/.exec(line)
    if (head) all[(at = head[1])] = ''
    else if (at !== null) all[at] += `${line}\n`
  }
  for (const v in all) all[v] = all[v].trim()
  return all
}

/** The GitHub names in authors.txt, one on a line. */
export const authors = (txt) => txt.split('\n').map((l) => l.replace(/#.*/, '').trim().replace(/^@/, '')).filter(Boolean)
