// What a script reaches outside Lumina, as its code says. A hint for who reads it, not a proof: code can hide what it does.

/** The code without its comments; the texts in it stay only when `texts`. */
export function strip(code, texts = false) {
  // (A "/" that begins a regular expression comes after an operator or a bracket, not after a value.)
  const part = /\/\/[^\n]*|\/\*[^]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\[^]|[^`\\])*`|(?<=[=(,:;!&|?{}\[\n]\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[a-z]*/g
  return code.replace(part, (m) => {
    if (m.startsWith('//') || m.startsWith('/*')) return ' '
    // (What is in ${…} of a text is code.)
    if (m[0] === '`') return texts ? m : ` ${[...m.matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1]).join(' ; ')} `
    return texts ? m : '""'
  })
}

const REACHES = {
  commands: /(?<![.\w$])shell\b/,
  files: /(?<![.\w$])fs\b/,
  network: /(?<![.\w$])(?:fetch\s*\(|(?:http|net|osc|dmx|login)\b\s*[.[])/
}
const PAGE = /\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon)|\b(?:src|href|action)\s*=\s*["']?\s*(?:https?:)?\/\/|url\(\s*["']?\s*(?:https?:)?\/\//i

/** `files`: [{ name, text }] of a package. Gives some of "commands", "files", "network". */
export function uses(files) {
  const found = new Set()
  for (const { name, text } of files) {
    if (/\.(js|mjs|cjs)$/i.test(name)) {
      const code = strip(text)
      for (const [what, how] of Object.entries(REACHES)) if (how.test(code)) found.add(what)
    }
    // (A page's own scripts, too: they have no shell and no files.)
    if (/\.(html?|css|svg)$/i.test(name) && PAGE.test(text)) found.add('network')
  }
  return Object.keys(REACHES).filter((k) => found.has(k))
}

/** Code that would come from somewhere else when the script runs: nobody has read that. */
export function foreign(files) {
  const all = []
  for (const { name, text } of files) {
    if (/\.(js|mjs|cjs)$/i.test(name)) {
      const code = strip(text, true)
      for (const m of code.matchAll(/(?<![.\w$])(?:require|import)\s*\(\s*([^)]*)\)/g)) {
        const what = m[1].trim()
        if (/^["'`]\s*(https?:)?\/\//i.test(what)) all.push({ name, what, sure: true })
        else if (!/^(["'])[^"']*\1$/.test(what)) all.push({ name, what, sure: false })
      }
    }
    if (/\.(html?|svg)$/i.test(name)) for (const m of text.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?\s*((?:https?:)?\/\/[^"'\s>]+)/gi)) all.push({ name, what: m[1], sure: true })
  }
  return all
}
