<script setup lang="ts">
import { computed } from 'vue'
import { sections, type Resume } from './defaults'
import { suggest } from './keywords'
import { compare, type Line } from './resume'
import Icon from './Icon.vue'
const cv = defineModel<Resume>({ required: true })
defineEmits<{ edit: [index: number] }>()
const props = defineProps<{ complete: boolean[]; lines: Line[] }>()
const result = computed(() => compare(props.lines, cv.value.terms))
const tips = [
  'Completa nombre, cargo, correo válido y teléfono.',
  'Agrega un resumen de tu experiencia.',
  'Completa cargo, empresa, fechas y logros de cada empleo.',
  'Indica título, institución y periodo de estudios.',
  'Incluye habilidades relevantes para el cargo.',
]
function changeOffer(event: Event) {
  const isAutomatic =
    !cv.value.terms.trim() || cv.value.terms === suggest(cv.value.job)
  cv.value.job = (event.target as HTMLTextAreaElement).value
  if (isAutomatic) cv.value.terms = suggest(cv.value.job)
}
</script>
<template>
  <div id="review" class="panel">
    <h1>Revisión ATS</h1>
    <p>Revisa tus datos y compara tu experiencia con una oferta.</p>
    <div class="checklist">
      <div class="row">
        <h2>Secciones básicas</h2>
        <strong>{{ complete.slice(0, 5).filter(Boolean).length }} de 5</strong>
      </div>
      <button
        v-for="(tip, i) in tips"
        :key="tip"
        class="flag"
        :class="{ warn: !complete[i] }"
        @click="$emit('edit', i)"
      >
        <Icon :name="complete[i] ? 'check' : 'warn'" />
        {{ complete[i] ? sections[i][1] : tip }}
        <span class="space"></span><Icon name="pen" />
      </button>
    </div>
    <h2>Comparar con una oferta</h2>
    <label
      >Pega la descripción del cargo
      <textarea
        :value="cv.job"
        rows="6"
        placeholder="Incluye los requisitos de la oferta…"
        @input="changeOffer"
      ></textarea>
    </label>
    <label
      >Palabras clave para comparar
      <textarea
        v-model="cv.terms"
        rows="3"
        placeholder="Vue, gestión de proyectos, inglés"
      ></textarea>
    </label>
    <p>
      Separa los términos con comas. Puedes ajustar las sugerencias y conservar
      tus cambios al editar la oferta.
    </p>
    <button
      class="link"
      v-if="cv.job && cv.terms !== suggest(cv.job)"
      @click="cv.terms = suggest(cv.job)"
    >
      Volver a sugerir términos
    </button>
    <div id="results" aria-live="polite">
      <template v-if="result.total">
        <h2>
          {{ result.found.length }} de {{ result.total }} términos en tu CV
        </h2>
        <h3 v-if="result.found.length">Encontrados</h3>
        <span v-for="term in result.found" :key="term" class="tag">{{
          term
        }}</span>
        <h3 v-if="result.missing.length">No encontrados</h3>
        <span v-for="term in result.missing" :key="term" class="tag miss">{{
          term
        }}</span>
        <p style="margin-top: 16px">
          La comparación es textual y puede omitir sinónimos. Agrega solo
          competencias que puedas demostrar. Este recuento no predice la
          selección.
        </p>
      </template>
      <p v-else>Agrega palabras clave para ver las coincidencias.</p>
    </div>
  </div>
</template>
