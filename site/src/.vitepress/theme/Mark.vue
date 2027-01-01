<script setup>
// The face of Lumina's icons, beside the name. It blinks once when the page opens, and when the pointer comes; never for who asks
// their system for less motion.
import { onMounted, ref } from 'vue'

const eye = ref('')
const arc = (smile) => {
  const s = Math.max(0, smile) * 23.89, y = 496.78 - (1 - smile) * 3.98
  return s < 1 ? `M414.71 ${y}H494.21` : `M414.71 ${y}A${(39.75 ** 2 + s * s) / (2 * s)} ${(39.75 ** 2 + s * s) / (2 * s)} 0 0 1 494.21 ${y}`
}
eye.value = arc(1)
const KEYS = [[0, 1], [90, 0], [150, 0], [270, 1.18], [340, 1], [420, 1], [490, 0], [530, 0], [620, 1]]
let playing = false
function blink() {
  if (playing || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  playing = true
  const start = performance.now()
  const frame = (now) => {
    const t = now - start, i = KEYS.findIndex(([k]) => k > t)
    if (i < 1 && t > 0) { eye.value = arc(1); playing = false; return }
    const [a, u] = KEYS[Math.max(0, i - 1)], [b, v] = KEYS[Math.max(1, i)]
    eye.value = arc(u + (v - u) * Math.min(1, Math.max(0, (t - a) / (b - a))))
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
onMounted(() => setTimeout(blink, 700))
defineExpose({ blink })
</script>

<template>
  <svg class="mark" viewBox="392 432 266 158" aria-hidden="true"><path :d="eye" class="eye" /><path d="M537.86 461.4V568.06L630.23 514.73Z" class="play" /></svg>
</template>
