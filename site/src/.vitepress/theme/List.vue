<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { data as scripts } from './scripts.data.mjs'
import Picture from './Picture.vue'
import { APPS, TYPES, apps, type, day, count } from './words.mjs'

const text = ref('')
const sort = ref('newest')
const filters = ref(false)
const picked = reactive({ app: [], type: [], tag: [] })
const has = { app: (s, v) => s.apps.includes(v), type: (s, v) => s.for.includes(v), tag: (s, v) => s.tags.includes(v) }

const row = (group, value, label) => ({ value, label, n: scripts.filter((s) => has[group](s, value)).length })
const groups = [
  { key: 'app', name: 'App', rows: Object.entries(APPS).map(([v, l]) => row('app', v, `Lumina ${l}`)) },
  { key: 'type', name: 'Type', rows: Object.entries(TYPES).map(([v, l]) => row('type', v, l)) },
  { key: 'tag', name: 'Tag', rows: [...new Set(scripts.flatMap((s) => s.tags))].sort().map((v) => row('tag', v, v)) }
]

const plain = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const texts = new Map(scripts.map((s) => [s.id, plain([s.name, s.description, s.author, s.id, ...s.tags].join(' '))]))
/** Every word that was typed, in any order. */
const found = computed(() => {
  const words = plain(text.value).split(/\s+/).filter(Boolean)
  return scripts.filter((s) => words.every((w) => texts.get(s.id).includes(w)))
})
const orders = {
  newest: (a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name, 'en'),
  name: (a, b) => a.name.localeCompare(b.name, 'en'),
  downloads: (a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name, 'en')
}
// (Two of one group: either. Two groups: both.)
const shown = computed(() =>
  found.value.filter((s) => Object.keys(picked).every((g) => !picked[g].length || picked[g].some((v) => has[g](s, v)))).sort(orders[sort.value]))
const number = computed(() => picked.app.length + picked.type.length + picked.tag.length)
const clear = () => Object.keys(picked).forEach((g) => (picked[g] = []))

// What is looked for is in the address: it can be sent, and Back finds it again.
function read() {
  const q = new URLSearchParams(location.search)
  text.value = q.get('q') ?? ''
  sort.value = q.get('sort') in orders ? q.get('sort') : 'newest'
  for (const g of groups) picked[g.key] = q.getAll(g.key).filter((v) => g.rows.some((r) => r.value === v))
}
onMounted(() => {
  read()
  addEventListener('popstate', read)
  watch([text, sort, picked], () => {
    const q = new URLSearchParams()
    if (text.value.trim()) q.set('q', text.value.trim())
    for (const g in picked) for (const v of picked[g]) q.append(g, v)
    if (sort.value !== 'newest') q.set('sort', sort.value)
    const to = `${location.pathname}${q.size ? `?${q}` : ''}`
    if (to !== location.pathname + location.search) history.replaceState(history.state, '', to)
  })
})
onUnmounted(() => removeEventListener('popstate', read))
</script>

<template>
  <div class="list">
    <div class="opening">
      <h1>Scripts and extensions</h1>
      <div>
        <p class="lead">Ready-made additions to Lumina, such as a log of the show or a tally light. Install one from its page, or download the file. All are free, under the MIT licence.</p>
        <p><a class="onward" href="/publish.html">Publish a script</a></p>
      </div>
    </div>
    <aside :class="{ open: filters }" id="filters">
      <fieldset v-for="g in groups" :key="g.key">
        <legend>{{ g.name }}</legend>
        <label v-for="r in g.rows" :key="r.value">
          <input v-model="picked[g.key]" type="checkbox" :value="r.value" /><span>{{ r.label }}</span><small>{{ r.n }}</small>
        </label>
      </fieldset>
    </aside>
    <section>
      <label class="search">
        <svg viewBox="0 0 16 16" class="lines"><circle cx="7" cy="7" r="4.6" /><path d="m10.5 10.5 3.3 3.3" /></svg>
        <input v-model="text" type="search" :placeholder="`Search ${count(scripts.length, 'script')}`" aria-label="Search" autocomplete="off" spellcheck="false" />
      </label>
      <div class="line">
        <button class="button filters" aria-controls="filters" :aria-expanded="filters" @click="filters = !filters">Filters<template v-if="number">, {{ number }}</template></button>
        <span class="count" role="status">{{ count(shown.length, 'script') }}</span>
        <select v-if="shown.length" v-model="sort" class="button" aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="name">Name</option>
          <option value="downloads">Downloads</option>
        </select>
      </div>
      <ul v-if="shown.length">
        <li v-for="s in shown" :key="s.id">
          <a :href="`/scripts/${s.id}.html`">
            <Picture :script="s" />
            <span class="what">
              <strong>{{ s.name }}</strong>
              <span>{{ s.description }}</span>
              <small class="wide">{{ s.author }}, version {{ s.version }}</small>
              <small class="phone">{{ apps(s.apps) }}, {{ s.author }}, version {{ s.version }}</small>
            </span>
            <span class="for wide"><span>{{ apps(s.apps) }}</span><span>{{ type(s.for) }}</span></span>
            <span class="numbers wide"><span>{{ day(s.date) }}</span><span>{{ count(s.downloads, 'download') }}</span></span>
          </a>
        </li>
      </ul>
      <div v-else class="none">
        <h2 v-if="text.trim()">No script for “{{ text.trim() }}”<template v-if="number"> with these filters</template></h2>
        <h2 v-else>No script with these filters</h2>
        <template v-if="number">
          <p v-if="found.length">Without them there {{ found.length === 1 ? 'is 1' : `are ${found.length}` }}.</p>
          <button class="button" @click="clear">Clear filters</button>
        </template>
        <button v-else class="button" @click="text = ''">Clear search</button>
      </div>
    </section>
  </div>
</template>
