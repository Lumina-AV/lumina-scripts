export const APPS = { cue: 'Cue', visuals: 'Visuals', live: 'Live' }
export const TYPES = { show: 'Template', extension: 'Extension' }

const sentence = (words) => words.map((w, i) => (i ? w.toLowerCase() : w)).join(', ')
export const apps = (all) => (all.length === 3 ? 'All apps' : all.map((a) => APPS[a]).join(', '))
export const type = (places) => sentence(['show', 'extension'].filter((p) => places.includes(p)).map((p) => TYPES[p]))
export const uses = (all) => sentence(all.map((u) => u[0].toUpperCase() + u.slice(1)))

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "2026-12-08" as 8 Dec 2026, the same on every computer. */
export function day(date) {
  const [y, m, d] = date.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}
export const size = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
export const count = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`
