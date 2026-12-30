<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { Content, useData, useRoute } from 'vitepress'
import List from './List.vue'
import Script from './Script.vue'

const { frontmatter, page, isDark } = useData()
const route = useRoute()
const open = ref(false)
const menu = ref(null)
watch(() => route.path, () => (open.value = false))

function away(e) {
  if (e.key === 'Escape' || (e.type === 'pointerdown' && !menu.value?.contains(e.target))) open.value = false
}
onMounted(() => { addEventListener('keydown', away); addEventListener('pointerdown', away) })
onUnmounted(() => { removeEventListener('keydown', away); removeEventListener('pointerdown', away) })
</script>

<template>
  <header class="top">
    <a class="name" href="/">Lumina Scripts</a>
    <div ref="menu" class="menu">
      <button class="icon more" aria-label="Menu" :aria-expanded="open" @click="open = !open">
        <svg viewBox="0 0 16 16"><circle cx="3" cy="8" r="1.1" /><circle cx="8" cy="8" r="1.1" /><circle cx="13" cy="8" r="1.1" /></svg>
      </button>
      <nav :class="{ open }">
        <a href="/" :aria-current="frontmatter.view ? 'page' : undefined">Scripts</a>
        <a href="/publish.html" :aria-current="page.relativePath === 'publish.md' ? 'page' : undefined">Publish</a>
        <a href="https://help.lumina-av.com/">Manual</a>
        <button class="icon" :aria-label="isDark ? 'Light' : 'Dark'" @click="isDark = !isDark">
          <svg viewBox="0 0 16 16" class="lines"><circle cx="8" cy="8" r="2.6" /><path d="M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9" /></svg>
        </button>
      </nav>
    </div>
  </header>
  <main>
    <div v-if="page.isNotFound" class="none"><h1>This page is not here</h1><a class="button" href="/">All scripts</a></div>
    <List v-else-if="frontmatter.view === 'list'" />
    <Script v-else-if="frontmatter.view === 'script'" :key="page.params.id" :json="page.params.script" />
    <Content v-else class="text narrow" />
  </main>
</template>
