<script setup lang="ts">
import { pasteResumeText } from './resumeText'
import { ref, nextTick, computed } from 'vue'
import { importResume } from './importResume'
import { buildLines, checks } from './resume'
import { version, type Version } from './portfolio'
import type { Resume } from './defaults'
import ResumeEditor from './ResumeEditor.vue'
import Icon from './Icon.vue'
const props = defineProps<{ source: string }>()
const emit = defineEmits<{ create: [value: Version]; top: [] }>()
const text = ref(props.source)
const cv = ref<Resume>(),
  pending = ref(''),
  error = ref('')
const ready = computed(
  () =>
    !!cv.value && !!cv.value.title.trim() && buildLines(cv.value).length > 0,
)
async function parse() {
  if (text.value.trim().length < 15 || text.value.length > 100000) return
  error.value = ''
  try {
    const result = importResume(text.value)
    cv.value = result.cv
    pending.value = result.pending
    await nextTick()
    emit('top')
  } catch (e) {
    error.value = (e as Error).message
  }
}
function save() {
  if (!ready.value || !cv.value) return
  cv.value.title = cv.value.title.trim()
  emit('create', version(cv.value))
}
function back() {
  if (
    cv.value &&
    !window.confirm(
      '¿Volver al texto original y descartar los ajustes de esta revisión?',
    )
  )
    return
  cv.value = undefined
  emit('top')
}
</script>
<template>
  <div class="importReview">
    <template v-if="!cv">
      <p>
        Revisa los saltos de línea. Los títulos como «Experiencia laboral» y
        «Educación» ayudan a separar las secciones.
      </p>
      <label
        >Texto del CV<textarea
          rows="11"
          v-model="text"
          @paste="pasteResumeText"
          placeholder="Pega el texto de tu CV o corrige el contenido del archivo"
        ></textarea>
      </label>
      <p class="help">
        La importación se hace en este dispositivo y no consume cupo de IA.
      </p>
      <p v-if="text.length > 100000 || text.trim().length < 15" class="help">
        Usa entre 15 y 100.000 caracteres.
      </p>
      <p role="alert" v-if="error">{{ error }}</p>
      <button
        class="primary"
        :disabled="text.trim().length < 15 || text.length > 100000"
        @click="parse"
      >
        Detectar secciones <Icon name="arrow" />
      </button>
    </template>
    <template v-else>
      <div class="notice">
        <Icon name="scan" />
        <div>
          <b>Revisa los datos detectados</b>
          <p>
            Experiencias detectadas · {{ cv.work.length }}<br />Estudios
            detectados · {{ cv.edu.length }}<br />
            <template v-if="cv.projects.length"
              >Proyectos detectados · {{ cv.projects.length }}<br
            /></template>
            Verifica los cargos, las empresas y las fechas. Tu CV actual se
            conservará.
          </p>
        </div>
      </div>
      <details>
        <summary>Consultar texto original</summary>
        <pre>{{ text }}</pre>
      </details>
      <details v-if="pending" open class="pending">
        <summary>Texto sin asignar</summary>
        <p>
          Copia lo que quieras conservar en los campos de abajo. Este texto
          queda fuera de la copia.
        </p>
        <pre>{{ pending }}</pre>
      </details>
      <label
        >Nombre de la copia<input v-model="cv.title" maxlength="80"
      /></label>
      <ResumeEditor
        v-model="cv"
        :complete="checks(cv)"
        name="Datos importados"
        reviewing
      />
      <div class="finish">
        <button class="primary" :disabled="!ready" @click="save">
          <Icon name="file" />Crear copia editable</button
        ><button class="link" @click="back">Volver al texto</button>
      </div>
      <p v-if="!ready" role="alert">
        Agrega un nombre para la copia y al menos un dato del CV.
      </p>
    </template>
  </div>
</template>
<style scoped>
.notice {
  display: flex;
  gap: 12px;
  background: #f3f0ff;
  color: #5035aa;
  padding: 16px;
  border-radius: 12px;
  font-size: 15px;
  margin: 12px 0;
}
.notice p {
  margin: 4px 0 0;
}
summary {
  cursor: pointer;
  color: #5139b0;
  font-weight: 600;
  font-size: 14px;
  padding: 8px 0;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 230px;
  overflow: auto;
  font-size: 14px;
  line-height: 1.55;
  font-family: inherit;
  background: #f6f7fa;
  padding: 14px;
  border-radius: 8px;
}
.pending {
  padding: 4px 14px;
  background: #fff6e5;
  border-radius: 10px;
}
.pending summary {
  color: #804906;
}
.importReview > label {
  margin: 15px 0 20px;
}
.finish {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  border-top: 1px solid var(--border);
  background: white;
  padding: 14px 0 0;
}
.primary {
  padding: 12px 17px;
}
.importReview :deep(h1) {
  font-size: 20px;
}
.importReview :deep(.fields label) {
  margin: 0;
}
</style>
