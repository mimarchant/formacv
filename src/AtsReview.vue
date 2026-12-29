<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { sections, sectionIndex, type Resume } from './defaults'
import { suggest } from './keywords'
import { analyze, prioritize } from './match'
import CompatibilityPanel from './CompatibilityPanel.vue'
import Icon from './Icon.vue'
const cv = defineModel<Resume>({ required: true })
defineEmits<{ edit: [index: number]; adapt: []; upload: []; audit: [] }>()
const props = defineProps<{ complete: boolean[]; isBase: boolean }>()
const initiallyEmpty = !cv.value.job
const result = computed(() => analyze(cv.value))
const proposal = computed(() => prioritize(cv.value))
const current = computed(() => ({
  skills: cv.value.skills,
  bodies: cv.value.work.map((j) => j.body),
}))
const canSort = computed(
  () => JSON.stringify(current.value) !== JSON.stringify(proposal.value),
)
const undo = ref<{ previous: typeof current.value; applied: string }>()
watch(current, (value) => {
  if (undo.value && JSON.stringify(value) !== undo.value.applied)
    undo.value = undefined
})
function apply(values: typeof current.value) {
  cv.value.skills = values.skills
  cv.value.work.forEach((job, i) => (job.body = values.bodies[i]))
}
function order() {
  const next = proposal.value
  undo.value = { previous: current.value, applied: JSON.stringify(next) }
  apply(next)
}
function restoreOrder() {
  if (undo.value) apply(undo.value.previous)
  undo.value = undefined
}
const basics = computed(() =>
  (
    [
      ['name', 'Completa nombre, cargo, correo válido y teléfono.'],
      ['summary', 'Agrega un resumen de tu experiencia.'],
      ['work', 'Completa cargo, empresa, fechas y logros.'],
      ['edu', 'Indica título, institución y periodo.'],
      ['skills', 'Incluye habilidades relevantes.'],
    ] as const
  ).map(([key, tip]) => {
    const index = sectionIndex(key)
    const done = props.complete[index]
    return { index, done, text: done ? sections[index][1] : tip }
  }),
)
function changeOffer(event: Event) {
  const automatic =
    !cv.value.terms.trim() || cv.value.terms === suggest(cv.value.job)
  cv.value.job = (event.target as HTMLTextAreaElement).value
  if (automatic) cv.value.terms = suggest(cv.value.job)
}
</script>
<template>
  <section id="review" class="panel">
    <h1>{{ isBase ? 'Revisión ATS' : cv.title }}</h1>
    <button v-if="isBase" class="link newVersion" @click="$emit('adapt')">
      <Icon name="target" />Crear una versión para una oferta
    </button>
    <button class="link newVersion" @click="$emit('audit')">
      <Icon name="scan" />Evaluar mi CV sin oferta
    </button>
    <button class="link newVersion" @click="$emit('upload')">
      <Icon name="upload" />Comparar otro CV en PDF o Word
    </button>
    <details class="offerDetails" :open="isBase || initiallyEmpty">
      <summary>Oferta y palabras clave</summary>
      <label
        >Descripción del cargo<textarea
          :value="cv.job"
          rows="4"
          placeholder="Pega los requisitos de la oferta…"
          @input="changeOffer"
        ></textarea>
      </label>
      <label
        >Palabras clave para comparar<textarea
          v-model="cv.terms"
          rows="3"
          placeholder="Separa los términos con comas"
        ></textarea>
      </label>
      <p class="help">
        Edita los términos sugeridos y separa cada requisito con una coma.
      </p>
      <button
        v-if="cv.job && cv.terms !== suggest(cv.job)"
        class="link"
        @click="cv.terms = suggest(cv.job)"
      >
        Volver a sugerir términos
      </button>
    </details>
    <CompatibilityPanel :cv="cv" />
    <div v-if="result.total" id="results">
      <div class="coverage" aria-live="polite">
        <div class="row">
          <h2>Coincidencias locales</h2>
          <strong>{{ result.found }} de {{ result.total }}</strong>
        </div>
        <div class="meter" aria-hidden="true">
          <i :style="{ width: (100 * result.found) / result.total + '%' }" />
        </div>
        <p>
          Presencia literal de los términos seleccionados. Este recuento no
          predice la selección.
        </p>
      </div>
      <div v-if="!isBase && (canSort || undo)" class="sortBox">
        <template v-if="undo">
          <strong>Orden actualizado</strong>
          <button class="link" @click="restoreOrder">
            <Icon name="undo" />Deshacer
          </button>
        </template>
        <template v-else>
          <button class="primary" @click="order">
            Priorizar logros y habilidades
          </button>
          <p class="help">
            Pone primero las habilidades y los logros con más coincidencias
            dentro de cada empleo. Conserva tu texto y las fechas.
          </p>
        </template>
      </div>
      <div v-if="result.missing.length" class="group">
        <h3>Sin mencionar · {{ result.missing.length }}</h3>
        <span v-for="term in result.missing" :key="term" class="tag miss">{{
          term
        }}</span>
        <p class="help">
          Si tienes esa experiencia, describe dónde la aplicaste y qué resultado
          obtuviste.
        </p>
        <button class="link" @click="$emit('edit', sectionIndex('work'))">
          Editar experiencia
        </button>
      </div>
      <div v-if="result.mentioned.length" class="group">
        <h3>Fuera de los logros · {{ result.mentioned.length }}</h3>
        <p class="help">
          Elige un término para editar la sección donde aparece.
        </p>
        <button
          v-for="m in result.mentioned"
          :key="m.term"
          class="mention"
          @click="$emit('edit', m.section)"
        >
          {{ m.term }}<span>{{ m.source }}</span
          ><Icon name="pen" />
        </button>
      </div>
      <div v-if="result.evidence.length" class="group">
        <h3>En tus logros · {{ result.evidence.length }}</h3>
        <details v-for="m in result.evidence" :key="m.term" class="quote">
          <summary>{{ m.term }} · {{ m.source }}</summary>
          <p>{{ m.text }}</p>
        </details>
      </div>
    </div>
    <div class="checklist">
      <div class="row">
        <h2>Secciones básicas</h2>
        <strong>{{ basics.filter((b) => b.done).length }} de {{ basics.length }}</strong>
      </div>
      <button
        v-for="{ index, done, text } in basics"
        :key="index"
        class="flag"
        :class="{ warn: !done }"
        @click="$emit('edit', index)"
      >
        <Icon :name="done ? 'check' : 'warn'" />{{ text }}<span class="space" /><Icon name="pen" />
      </button>
    </div>
  </section>
</template>
