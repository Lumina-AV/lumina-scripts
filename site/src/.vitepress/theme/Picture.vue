<script setup>
// An author's picture, or the first lines of the script.
defineProps({ script: Object })
</script>

<template>
  <img v-if="script.picture" class="picture" :src="script.picture" alt="" loading="lazy" />
  <pre v-else class="picture code" aria-hidden="true">{{ script.code.join('\n') }}</pre>
</template>
