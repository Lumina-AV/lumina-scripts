// Whose scripts a pull request touches, and whether they are its author's. A warning, never a refusal.
//
// The pull request's own files are not taken from it, only their names: authors.yml runs with the right to write a comment, on
// the published branch. So who the authors are is what is published, not what the pull request says.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, authors, text } from './lib.mjs'

export const MARK = '<!-- lumina: authors -->'

/** `names`: the files it changes, their old names too. `authorsOf(id)`: as published, or null for a new script. */
export function who(by, names, authorsOf) {
  const touched = new Set()
  const others = []
  let outside = false
  for (const name of names) {
    const id = /^scripts\/([^/]+)\//.exec(name)?.[1]
    if (id) touched.add(id)
    else outside = true
  }
  const all = [...touched].sort().map((id) => {
    const known = authorsOf(id)
    const state = !known ? 'new' : known.some((a) => a.toLowerCase() === by.toLowerCase()) ? 'own' : 'other'
    if (state === 'other') others.push(id)
    return { id, state, authors: known ?? [] }
  })
  return { scripts: all, others, outside }
}

/** The comment, or nothing when there is nothing to warn of. (An id is a folder's name of the pull request: only plain ones are shown.) */
export function comment(by, { scripts, others, outside }) {
  if (!others.length && !outside) return ''
  const plain = (s) => (/^[a-z0-9.-]{1,80}$/.test(s) ? `\`${s}\`` : 'a folder with an odd name')
  const lines = [MARK]
  if (others.length) {
    lines.push(`**@${by} is not an author of:**`, '')
    for (const s of scripts.filter((s) => s.state === 'other')) lines.push(`- ${plain(s.id)}, by ${s.authors.map((a) => `@${a}`).join(', ')}`)
    lines.push('', 'Its author can say here whether this is wanted.')
  }
  if (outside) lines.push(...(others.length ? [''] : []), 'It changes files outside `scripts`: the tools, the website or the rules.')
  return lines.join('\n')
}

if (process.argv[1] === import.meta.filename) {
  const [by, list, out] = process.argv.slice(2)
  const names = readFileSync(list, 'utf8').split('\n').filter(Boolean)
  const found = who(by, names, (id) => {
    if (!/^[a-z0-9.-]{1,80}$/.test(id)) return null
    const file = join(ROOT, 'scripts', id, 'authors.txt')
    return existsSync(file) ? authors(text(file)) : null
  })
  writeFileSync(join(out, 'comment.md'), comment(by, found))
  writeFileSync(join(out, 'result.json'), JSON.stringify({ other: found.others.length > 0, outside: found.outside, isNew: found.scripts.some((s) => s.state === 'new') }))
}
