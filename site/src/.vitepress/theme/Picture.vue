<script setup>
import { colour } from './colour.mjs'
// An author's picture, or the first lines of the script.
defineProps({ script: Object })
</script>

<template>
  <img v-if="script.picture" class="picture" :src="script.picture" alt="" loading="lazy" />
  <pre v-else class="picture code" aria-hidden="true" v-html="colour(script.code.join('\n'))" />
</template>
