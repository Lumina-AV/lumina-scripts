import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { check } from '../tools/check.mjs'
import { ids } from '../tools/lib.mjs'

const ID = 'studio-nord.score'
const good = { id: ID, name: 'Score', version: '1.2', author: 'Studio Nord', description: 'A scoreboard.', lumina: '0.1', for: 'show', apps: ['live', 'visuals'], tags: ['Scores'] }

/** A repository with one script; `change` gets a function that writes one of its files. */
function made(t, manifest = {}, change = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'lumina-scripts-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const put = (name, data) => {
    const file = join(root, 'scripts', ID, name)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, data)
  }
  put('package/extension.json', JSON.stringify({ ...good, ...manifest }))
  put('package/main.js', 'log("on");\n')
  put('README.md', 'Two teams and their points, on a page over the picture.\n')
  put('CHANGELOG.md', '## 1.2\n\nLonger names.\n\n## 1.0\n\nFirst version.\n')
  put('authors.txt', 'nord\n')
  change(put, join(root, 'scripts', ID))
  return root
}
const says = (t, manifest, change, options) => check(ID, { root: made(t, manifest, change), ...options })
const refused = (r, how) => assert.ok(r.errors.some((e) => how.test(e)), `${how} in ${JSON.stringify(r)}`)

test('what is here can be published', () => {
  for (const id of ids()) assert.deepEqual(check(id).errors, [], id)
  assert.ok(ids().length > 0)
})

test('a right one passes', (t) => assert.deepEqual(says(t), { errors: [], warnings: [] }))

test('what it says of itself', (t) => {
  refused(says(t, { id: 'other.score' }), /"id" is "other.score"/)
  refused(says(t, { version: 1.2 }), /"version" is a version/)
  refused(says(t, { version: '1.02' }), /"version" is a version/)
  refused(says(t, { for: 'window' }), /"for" is/)
  refused(says(t, { apps: [] }), /"apps" is/)
  refused(says(t, { tags: ['Best'] }), /"tags" has/)
  refused(says(t, { license: 'GPL-3.0' }), /"MIT"/)
  refused(says(t, { homepage: 'javascript:alert(1)' }), /"homepage"/)
  refused(says(t, { name: 'Sc\u202eore' }), /cannot be seen/)
  refused(says(t, { description: undefined }), /"description" is missing/)
  refused(says(t, { version: '1.3' }), /CHANGELOG.md says nothing/)
})

test('its files are those Lumina takes', (t) => {
  refused(says(t, {}, (put) => put('package/CON.txt', 'x')), /not every system/)
  refused(says(t, {}, (put) => put('package/.env', 'x')), /hidden/)
  refused(says(t, {}, (put) => put('notes.txt', 'x')), /in the folder "package"/)
  refused(says(t, {}, (put) => put('package/big.bin', Buffer.alloc(21 * 1024 * 1024))), /20 at most/)
  refused(says(t, {}, (put, dir) => symlinkSync('/etc/hosts', join(dir, 'package/hosts'))), /is a link/)
  refused(says(t, { main: 'start.js' }), /no package\/start.js/)
  refused(says(t, {}, (put) => put('picture.png', '<svg onload="x">')), /not a picture/)
})

test('its code is read, never run', (t) => {
  assert.deepEqual(says(t, {}, (put) => put('package/main.js', 'globalThis.ran = true;\nconst r = await fetch("http://10.0.0.2/");\n')).errors, [])
  assert.equal(globalThis.ran, undefined)
  refused(says(t, {}, (put) => put('package/main.js', 'const a = 1;\nconst = 2;\n')), /main.js: .*line 2/)
})

test('code from somewhere else is refused', (t) => {
  refused(says(t, {}, (put) => put('package/main.js', 'const x = require("https://example.com/x.js");')), /loads code from/)
  refused(says(t, {}, (put) => put('package/page.html', '<script src="//cdn.example.com/x.js"></script>')), /loads code from/)
  assert.match(says(t, {}, (put) => put('package/main.js', 'const x = require(params.get("Library"));')).warnings[0], /look where/)
  assert.deepEqual(says(t, {}, (put) => put('package/main.js', '// require("https://example.com/x.js")\nconst x = require("lib/x.js");')), { errors: [], warnings: [] })
})

test('pictures of a README are in its folder', (t) => {
  refused(says(t, {}, (put) => put('README.md', 'Two teams and their points, on a page. ![x](https://example.com/x.png)')), /not in "pictures"/)
})

test('against what is published', (t) => {
  const base = made(t)
  const now = (manifest, change) => says(t, manifest, change, { base, by: 'nord' })
  assert.deepEqual(now(), { errors: [], warnings: [] })
  assert.deepEqual(now({}, (put) => put('README.md', 'Two teams and their points. The words here are new.')).errors, [])
  refused(now({}, (put) => put('package/main.js', 'log("changed");')), /needs a version after 1.2/)
  refused(now({ version: '1.1' }, (put) => put('CHANGELOG.md', '## 1.1\nx')), /1.1 is before 1.2/)
  assert.deepEqual(now({ version: '1.10' }, (put) => put('CHANGELOG.md', '## 1.10\nx')).errors, [])
})

test('a new one names who proposes it', (t) => {
  const empty = mkdtempSync(join(tmpdir(), 'lumina-scripts-'))
  t.after(() => rmSync(empty, { recursive: true, force: true }))
  assert.match(says(t, {}, undefined, { base: empty, by: 'somebody' }).warnings[0], /not in its authors.txt/)
  assert.deepEqual(says(t, {}, undefined, { base: empty, by: 'Nord' }).warnings, [])
})
