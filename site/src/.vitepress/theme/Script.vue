<script setup>
import { onMounted, ref } from 'vue'
import Picture from './Picture.vue'
import { APPS, type, uses, day, size } from './words.mjs'

const props = defineProps({ json: String })
const script = JSON.parse(props.json)
const repository = __REPOSITORY__
const last = script.versions[0]
const report = `${repository}/issues/new?${new URLSearchParams({ title: `${script.name} ${last.version}: `, body: `\n\n${script.id} ${last.version}` })}`
const where = script.for.includes('show')
  ? 'It goes in Templates, to add to any show, or straight into the open one. Nothing runs until you run it.'
  : 'It is added to Extensions, turned off. Nothing runs until you turn it on.'

const phone = ref(false)
const opening = ref('')
const copied = ref(false)
onMounted(() => {
  // (An iPad says that it is a Mac; no Mac has a touch screen.)
  phone.value = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)
})

/** Only the id: Lumina finds the file by itself, in the list it knows. */
function install(app) {
  opening.value = app
  location.href = `lumina-${app}://install/${script.id}`
}
async function copy() {
  await navigator.clipboard.writeText(location.origin + location.pathname)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <article class="script">
    <a class="back" href="/">← All scripts</a>
    <div class="head">
      <h1>{{ script.name }}</h1>
      <p>{{ script.description }}</p>
      <Picture v-if="script.picture" :script="script" />
    </div>
    <div class="side">
      <div v-if="phone" class="install">
        <h2>Lumina runs on a computer</h2>
        <p>Open this page there to install it.</p>
        <div class="buttons"><button class="button main" @click="copy">{{ copied ? 'Copied' : 'Copy link' }}</button><a class="button" :href="last.url" download>Download</a></div>
      </div>
      <div v-else-if="opening" class="install" role="status">
        <h2>Opening Lumina {{ APPS[opening] }}…</h2>
        <p>Nothing happened? Download the file and double-click it.</p>
        <div class="buttons"><a class="button main" :href="last.url" download>Download</a><button class="button" @click="install(opening)">Try again</button></div>
      </div>
      <div v-else class="install">
        <button class="button main" @click="install(script.apps[0])">Install in Lumina {{ APPS[script.apps[0]] }}</button>
        <div v-if="script.apps.length > 1" class="buttons">
          <button v-for="a in script.apps.slice(1)" :key="a" class="button" @click="install(a)">Lumina {{ APPS[a] }}</button>
        </div>
        <a class="file" :href="last.url" download>Download the file, {{ size(last.size) }}</a>
        <p>{{ where }}</p>
      </div>
      <dl>
        <div><dt>Version</dt><dd>{{ last.version }}, {{ day(last.date) }}</dd></div>
        <div><dt>Author</dt><dd><a :href="`/?q=${encodeURIComponent(script.author)}`">{{ script.author }}</a></dd></div>
        <div><dt>For</dt><dd>{{ script.apps.map((a) => `Lumina ${APPS[a]}`).join(', ') }}</dd></div>
        <div><dt>Type</dt><dd>{{ type(script.for) }}</dd></div>
        <div><dt>Needs</dt><dd>Lumina {{ last.lumina }}</dd></div>
        <div v-if="last.uses.length"><dt>Uses</dt><dd class="uses">{{ uses(last.uses) }}</dd></div>
        <div><dt>Licence</dt><dd>MIT</dd></div>
        <div><dt>Downloads</dt><dd>{{ script.downloads.toLocaleString('en-US') }}</dd></div>
        <div><dt>Tags</dt><dd><template v-for="(t, i) in script.tags" :key="t"><template v-if="i">, </template><a :href="`/?tag=${encodeURIComponent(t)}`">{{ t }}</a></template></dd></div>
        <div v-if="script.homepage"><dt>Website</dt><dd><a :href="script.homepage" rel="nofollow noreferrer">{{ script.homepage.replace(/^https:\/\/|\/$/g, '') }}</a></dd></div>
        <div><dt>Source</dt><dd><a :href="`${repository}/tree/main/scripts/${script.id}`">GitHub</a></dd></div>
        <div><dt>Problem?</dt><dd><a :href="report">Report it</a></dd></div>
      </dl>
    </div>
    <div class="body">
      <div class="text" v-html="script.readme" />
      <div class="text"><h2>Versions</h2></div>
      <ol class="versions">
        <li v-for="v in script.versions" :key="v.version"><strong>{{ v.version }}</strong><span>{{ day(v.date) }}</span><p>{{ v.changes }}</p></li>
      </ol>
    </div>
  </article>
</template>
