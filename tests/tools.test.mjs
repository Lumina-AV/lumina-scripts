import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ROOT, compare, changes, ids, json, text } from '../tools/lib.mjs'
import { uses } from '../tools/uses.mjs'
import { zip } from '../tools/zip.mjs'
import { pack } from '../tools/pack.mjs'
import { fromGitHub, index, firstLines, pictureOf } from '../tools/index.mjs'
import { who, comment } from '../tools/who.mjs'
import { block } from '../site/src/.vitepress/theme/colour.mjs'

test('versions, number by number', () => {
  assert.equal(compare('1.10', '1.9'), 1)
  assert.equal(compare('1.0', '1.0.0'), 0)
  assert.equal(compare('0.9.9', '1.0'), -1)
})

test('what changed, by version', () => assert.deepEqual(changes('# Score\n## 1.3\n\nExtra time.\n- b\n## v1.2\nNames\n'), { 1.3: 'Extra time.\n- b', 1.2: 'Names' }))

test('what a script uses', () => {
  const js = (text) => uses([{ name: 'main.js', text }])
  assert.deepEqual(js('shell.run("ls"); fs.read("a"); osc.send("a", "/b")'), ['commands', 'files', 'network'])
  assert.deepEqual(js('// shell.run("ls")\nlog("fs.read and fetch(x)"); my.fs.read; const shells = 1;'), [])
  assert.deepEqual(js('log(`${fs.read("a")}`)'), ['files'])
  assert.deepEqual(js('const c = globalThis; const { run } = shell;'), ['commands'])
  assert.deepEqual(js('const url = /https?:\\/\\//; net.tcp.connect("a", 1)'), ['network'])
  assert.deepEqual(js('const me = await login.oidc({ issuer })'), ['network'])
  assert.deepEqual(js('dmx.on(1, log)'), ['network'])
  assert.deepEqual(js("const login = 1; my.dmx.send(1); log('login.oidc')"), [])
  assert.deepEqual(uses([{ name: 'page.html', text: '<img src="https://example.com/a.png">' }]), ['network'])
  assert.deepEqual(uses([{ name: 'page.html', text: '<img src="a.png">' }]), [])
})

test('a zip that others open, the same each time', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'lumina-zip-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const files = [{ name: 'main.js', data: Buffer.from('log(1);\n'.repeat(100)) }, { name: 'pictures/è.bin', data: Buffer.from([1, 2, 3]) }, { name: 'empty', data: Buffer.alloc(0) }]
  assert.ok(zip(files).equals(zip(files)))
  writeFileSync(join(dir, 'a.zip'), zip(files))
  const out = execFileSync('python3', ['-I', '-c', 'import sys,zipfile,json\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({i.filename:len(z.read(i)) for i in z.infolist()}))', join(dir, 'a.zip')])
  assert.deepEqual(JSON.parse(out), { 'main.js': 800, 'pictures/è.bin': 3, empty: 0 })
})

const release = (record, more = {}) => ({
  tag_name: `${record.id}-${record.version}`, published_at: '2026-12-12T10:00:00Z',
  body: `${record.changes}\n\n\`\`\`json\n${JSON.stringify(record)}\n\`\`\``,
  assets: [{ name: record.file, size: record.size, digest: `sha256:${record.sha256}`, browser_download_url: `https://github.com/x/y/releases/download/t/${record.file}`, download_count: 7 }], ...more
})

test('the index, from the releases', () => {
  const { record } = pack(ids()[0])
  const newer = { ...record, version: '1.10', lumina: '9.0', file: 'b.luminascript' }
  const all = index(fromGitHub([[release(record)], [release(newer), release({ ...record, version: '3.0' }, { draft: true })]]), [], new Set([record.id]))
  assert.deepEqual(all.scripts[0].versions.map((v) => v.version), ['1.10', '1.0'])
  assert.equal(all.scripts[0].downloads, 14)
  assert.equal(all.scripts[0].versions[1].date, '2026-12-12')
  // One that was withdrawn is offered no more, and those who have it are told.
  const without = index(fromGitHub([release(record)]), [{ id: record.id, reason: 'x', date: '2026-12-30' }], new Set([record.id]))
  assert.equal(without.scripts.length, 0)
  assert.equal(without.withdrawn[0].reason, 'x')
  assert.equal(index(fromGitHub([release(record)]), [], new Set()).scripts.length, 0)
})

test('a picture is in the index with its size and hash', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'lumina-picture-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'scripts', 'a.one'), { recursive: true })
  assert.equal(pictureOf('a.one', root), undefined)
  writeFileSync(join(root, 'scripts', 'a.one', 'picture.png'), 'abc')
  assert.deepEqual(pictureOf('a.one', root), { url: '/files/a.one/picture.png', size: 3, sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' })
  const { record } = pack(ids()[0])
  assert.equal(index(fromGitHub([release(record)]), [], new Set([record.id]), () => ({ url: '/p.png' })).scripts[0].picture.url, '/p.png')
})

test('a release cannot say that it is another', () => {
  const { record } = pack(ids()[0])
  assert.throws(() => fromGitHub([release(record, { tag_name: 'somebody.else-1.0' })]), /says that it is/)
  const wrong = release(record)
  wrong.assets[0].digest = 'sha256:00'
  assert.throws(() => fromGitHub([wrong]), /not the one that was published/)
  // A record written into what changed is not the release's.
  const forged = { ...record, changes: `\`\`\`json\n${JSON.stringify({ ...record, id: 'somebody.else' })}\n\`\`\`` }
  assert.equal(fromGitHub([release(forged)])[0].id, record.id)
})

test('the tags that Publish names are those that pass', () => {
  const page = text(join(ROOT, 'site', 'src', 'publish.md'))
  assert.equal(/one to four of ([^.]+)\./.exec(page)[1], json(join(ROOT, 'tags.json')).join(', '))
})

test('the first lines that do something', () => assert.deepEqual(firstLines('/* a\n b */\n// c\n\nlog(1);\n  // d\nlog(2);'), ['log(1);', 'log(2);']))

test('code in colours is still text', () => {
  const all = `log("<img src=x onerror=1>", '</span>', 12); // <b>&amp;</b>\n\`\${a}<i>\`; <script>x</script> "no end <u>`
  const html = block(all, 'js')
  const plain = html.replace(/<span style="color:#[0-9A-F]{6}">|<\/span>/g, '')
  assert.doesNotMatch(plain, /[<>]/)
  assert.equal(plain.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'), all)
  assert.match(html, /<span style="color:#E8B03A">log<\/span>/)
  assert.equal(block('<a> const', ''), '&lt;a&gt; const')
})

test('whose scripts a pull request touches', () => {
  const known = { 'a.one': ['Anna'], 'b.two': ['bob', 'carl'] }
  const of = (id) => known[id] ?? null
  assert.equal(comment('anna', who('anna', ['scripts/a.one/README.md', 'scripts/c.new/README.md'], of)), '')
  const other = who('anna', ['scripts/a.one/x', 'scripts/b.two/package/main.js'], of)
  assert.deepEqual(other.others, ['b.two'])
  assert.match(comment('anna', other), /`b.two`, by @bob, @carl/)
  assert.match(comment('anna', who('anna', ['tools/check.mjs'], of)), /outside `scripts`/)
  // (What a pull request names is not written into the comment as it is.)
  assert.doesNotMatch(comment('anna', { scripts: [{ id: '`<img>', state: 'other', authors: ['x'] }], others: ['`<img>'], outside: false }), /<img>/)
})
