<script setup>
import { ref, watch } from 'vue'
import { Content, useData, useRoute } from 'vitepress'
import List from './List.vue'
import Script from './Script.vue'
import Mark from './Mark.vue'

const { frontmatter, page, isDark } = useData()
const route = useRoute()
const open = ref(false)
const mark = ref()
watch(() => route.path, () => (open.value = false))

const site = 'https://lumina-av.com'
const pages = [['Cue', `${site}/cue.html`], ['Visuals', `${site}/visuals.html`], ['Live', `${site}/live.html`], ['Download', `${site}/download.html`], ['Manual', 'https://help.lumina-av.com/']]
const lumina = 'https://github.com/Lumina-AV/Lumina'
const groups = [
  ['Apps', [['Lumina Cue', `${site}/cue.html`], ['Lumina Visuals', `${site}/visuals.html`], ['Lumina Live', `${site}/live.html`]]],
  ['Use it', [['Download', `${site}/download.html`], ['Manual', 'https://help.lumina-av.com/'], ['Scripts', '/']]],
  ['About', [['Source code', lumina], ['Report a problem', `${lumina}/issues`], ['Licences', `${site}/licences.html`]]]
]
</script>

<template>
  <a class="skip" href="#content">Skip to the content</a>
  <header class="bar" @keydown.esc="open = false">
    <div class="wrap">
      <a class="name" href="https://lumina-av.com/" aria-label="Lumina, home page" @pointerenter="mark?.blink()"><Mark ref="mark" />Lumina</a>
      <nav id="menu" aria-label="Main" :class="{ open }">
        <a v-for="[name, to] in pages" :key="name" :href="to">{{ name }}</a>
        <a href="/" :aria-current="frontmatter.view === 'list' ? 'page' : 'true'" @click="open = false">Scripts</a>
      </nav>
      <a class="button main small" href="https://lumina-av.com/download.html">Download</a>
      <button type="button" class="menu" aria-controls="menu" :aria-expanded="open" aria-label="Menu" @click="open = !open"><span /><span /><span /></button>
    </div>
  </header>
  <main id="content" class="wrap" tabindex="-1">
    <div v-if="page.isNotFound" class="none"><h1>This page does not exist</h1><p class="lead">The address may be wrong, or the script is no longer here.</p><a class="button main" href="/">All scripts</a></div>
    <List v-else-if="frontmatter.view === 'list'" />
    <Script v-else-if="frontmatter.view === 'script'" :key="page.params.id" :json="page.params.script" />
    <Content v-else class="text narrow" />
  </main>
  <footer class="wrap foot">
    <div class="about">
      <strong>Lumina</strong>
      <p>Show control for theatre, events and installations.</p>
    </div>
    <nav aria-label="Footer">
      <div v-for="[name, links] in groups" :key="name"><h2>{{ name }}</h2><a v-for="[text, to] in links" :key="text" :href="to">{{ text }}</a></div>
    </nav>
    <div class="last">
      <p class="legal">Lumina by <a href="https://cvm.it">CVM Eventi</a>, under the Mozilla Public License 2.0. NDI® is a registered trademark of Vizrt NV.</p>
      <button type="button" class="theme" @click="isDark = !isDark"><span class="in-dark">Light theme</span><span class="in-light">Dark theme</span></button>
    </div>
  </footer>
</template>
