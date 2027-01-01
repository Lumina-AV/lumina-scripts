// Code in the colours of Lumina's script editor. Every character that is not one of its words goes through escape(): a script, and
// what it says, come from anybody.
const COLOURS = { Comment: '#8E9093', String: '#8FD19E', Keyword: '#C59BFF', Lumina: '#E8B03A', Number: '#F0A070', Literal: '#F0A070' }
const WORDS = {
  Keyword: 'const let var function return if else for of in while do break continue switch case default try catch finally throw new class extends async await typeof instanceof delete this yield static get set',
  Literal: 'true false null undefined NaN Infinity',
  Lumina: 'lumina osc midi timecode script log warn error console sleep setTimeout setInterval clearTimeout clearInterval Number http fetch net fs shell require params graphics String Math Date JSON Promise'
}
const kinds = new Map(Object.entries(WORDS).flatMap(([kind, all]) => all.split(' ').map((w) => [w, kind])))
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// (A string without its end: the picture of a script has the first letters of a line alone.)
const TOKEN = /(?<Comment>\/\/.*|\/\*[\s\S]*?\*\/)|(?<String>"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(?<Number>\b0[xX][0-9a-fA-F]+|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|[A-Za-z_$][\w$]*|[\s\S]/g

/** The code as HTML. */
export const colour = (code) =>
  [...code.matchAll(TOKEN)].map((m) => {
    const kind = Object.keys(m.groups).find((k) => m.groups[k] !== undefined) ?? kinds.get(m[0])
    return kind ? `<span style="color:${COLOURS[kind]}">${escape(m[0])}</span>` : escape(m[0])
  }).join('')

/** A block of a page's text: a script or JSON in colours, anything else as it is. */
export const block = (code, language) => (/^(js|javascript|json)\b/.test(language ?? '') ? colour(code) : escape(code))
