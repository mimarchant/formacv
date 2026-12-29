<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue'
import { accents, headlineFont, pageMargins, type Design } from './design'
import type { Line } from './resume'
import Icon from './Icon.vue'
const props = defineProps<{ lines: Line[]; wide: boolean; design: Design }>()
const emit = defineEmits<{ toggle: []; pages: [count: number] }>()
const view = ref<HTMLElement>()
const paper = ref<HTMLElement>()
const width = ref(794)
const height = ref(1123)
const zoom = ref(0)
const pages = ref(1)
const margins = computed(() => pageMargins(props.design))
// Calcula las páginas del PDF. La hoja usa las mismas medidas al imprimir.
function count() {
  const el = paper.value
  const last = el?.lastElementChild as HTMLElement | null
  if (!el || !last || !el.offsetHeight) return
  const px = (mm: number) => (mm * 96) / 25.4
  const used = last.offsetTop + last.offsetHeight - px(margins.value.y)
  const value = Math.max(1, Math.ceil(used / px(297 - 2 * margins.value.y)))
  pages.value = value
  emit('pages', value)
}
// @page no admite variables, por eso los márgenes se escriben en un estilo.
const pageStyle = document.createElement('style')
watchEffect(() => {
  const { x, y } = margins.value
  pageStyle.textContent = `@page { size: A4; margin: ${y}mm ${x}mm; }`
})
const scale = computed(
  () => zoom.value || Math.min(1, (width.value * 0.86) / 794),
)
const label = computed(() =>
  props.wide ? 'Volver al editor' : 'Ampliar vista previa',
)
const observer = new ResizeObserver(() => {
  if (view.value?.clientWidth) width.value = view.value.clientWidth
  if (paper.value?.offsetHeight) height.value = paper.value.offsetHeight
  count()
})
onMounted(() => {
  document.head.append(pageStyle)
  count()
  observer.observe(view.value!)
  observer.observe(paper.value!)
})
onUnmounted(() => {
  observer.disconnect()
  pageStyle.remove()
})
watch(() => [props.lines, props.design], count, { deep: true, flush: 'post' })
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
      <b>Vista previa</b><span class="size">A4</span
      ><span
        class="size pages"
        role="status"
        title="Páginas del PDF. En Word puede variar."
        >{{ pages }} {{ pages === 1 ? 'página' : 'páginas' }}</span
      >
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
          :class="[design.template, design.spacing]"
          :style="{
            '--accent': accents[design.accent],
            '--headline': headlineFont(design),
            '--font': design.font,
            padding: margins.y + 'mm ' + margins.x + 'mm',
            transform: 'scale(' + scale + ')',
          }"
          ref="paper"
        >
          <template v-if="!lines.length">
            <p class="name" style="color: #8d98a7">Tu nombre</p>
            <p class="role">Tu cargo profesional</p>
          </template>
          <template v-for="([kind, value], i) in lines" :key="i">
            <p v-if="kind === 'entry'" class="entry">
              <span v-for="part in value.split('\t')" :key="part">{{
                part
              }}</span>
            </p>
            <p v-else :class="kind">{{ value }}</p>
          </template>
        </article>
      </div>
    </div>
  </section>
</template>
