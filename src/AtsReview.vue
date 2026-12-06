<script setup lang="ts">
import { computed } from 'vue'
import { sections, type Resume } from './defaults'
import { suggest } from './keywords'
import { compare, type Line } from './resume'
import Icon from './Icon.vue'
const cv = defineModel<Resume>({ required: true })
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
  cv.value.job = (event.target as HTMLTextAreaElement).value
  cv.value.terms = suggest(cv.value.job)
}
</script>
<template>
  <div id="review">
    <h2>Revisión del CV</h2>
    <div
      v-for="(tip, i) in tips"
      :key="tip"
      class="flag"
      :class="{ warn: !complete[i] }"
    >
      <Icon :name="complete[i] ? 'check' : 'warn'" />{{
        complete[i] ? sections[i][1] + ' · completo' : tip
      }}
    </div>
    <p>La plantilla usa una sola columna y texto seleccionable.</p>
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
      Separa los requisitos con comas. Si cambias la oferta, se actualizarán las
      sugerencias.
    </p>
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
