<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { accents, headlineFont, type Design } from './design'
import type { Line } from './resume'
import Icon from './Icon.vue'
const props = defineProps<{ lines: Line[]; wide: boolean; design: Design }>()
defineEmits<{ toggle: [] }>()
const view = ref<HTMLElement>()
const paper = ref<HTMLElement>()
const width = ref(794)
const height = ref(1123)
const zoom = ref(0)
const scale = computed(
  () => zoom.value || Math.min(1, (width.value * 0.86) / 794),
)
const label = computed(() =>
  props.wide ? 'Volver al editor' : 'Ampliar vista previa',
)
const observer = new ResizeObserver(() => {
  if (view.value?.clientWidth) width.value = view.value.clientWidth
  if (paper.value?.offsetHeight) height.value = paper.value.offsetHeight
})
onMounted(() => {
  observer.observe(view.value!)
  observer.observe(paper.value!)
})
onUnmounted(() => observer.disconnect())
watch(
  () => props.wide,
  () => (zoom.value = 0),
)
function adjust(step: number) {
  zoom.value = Math.min(
    1.6,
    Math.max(0.3, Math.round(scale.value * 100 + step) / 100),
  )
}
</script>
<template>
  <section id="stage">
    <div class="tools">
      <b>Vista previa</b><span class="size">A4</span>
      <div class="space"></div>
      <div class="zoom">
        <button
          aria-label="Reducir"
          :disabled="scale <= 0.3"
          @click="adjust(-10)"
        >
          −
        </button>
        <button id="percent" title="Ajustar al ancho" @click="zoom = 0">
          {{ Math.round(scale * 100) }}%
        </button>
        <button
          aria-label="Ampliar"
          :disabled="scale >= 1.6"
          @click="adjust(10)"
        >
          +
        </button>
      </div>
      <button
        id="expand"
        :aria-label="label"
        :title="label"
        @click="$emit('toggle')"
      >
        <Icon :name="wide ? 'close' : 'expand'" />
      </button>
    </div>
    <div id="view" ref="view">
      <div
        id="paperwrap"
        :style="{ width: 794 * scale + 'px', height: height * scale + 'px' }"
      >
        <article
          id="paper"
          :class="[design.template, { compact: design.compact }]"
          :style="{
            '--accent': accents[design.accent],
            '--headline': headlineFont(design),
            '--font': design.font,
            transform: 'scale(' + scale + ')',
          }"
          ref="paper"
        >
          <template v-if="!lines.length">
            <p class="name" style="color: #8d98a7">Tu nombre</p>
            <p class="role">Tu cargo profesional</p>
          </template>
          <p v-for="([kind, value], i) in lines" :key="i" :class="kind">
            {{ value }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>
