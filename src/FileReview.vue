<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { readResume } from './readResume'
import { demo } from './defaults'
import { buildLines } from './resume'
import type { Resume } from './defaults'
import { prepare, redact, type Payload } from './compatibility'
import CompatibilityPanel from './CompatibilityPanel.vue'
import Icon from './Icon.vue'
import ImportReview from './ImportReview.vue'
import type { Version } from './portfolio'
defineEmits<{ create: [value: Version] }>()
const original = ref('')
const importingText = ref<string>()
const draftUsed = ref(false)

const props = defineProps<{
  offer: string
  audit?: boolean
  importing?: boolean
  current?: Resume
}>()
const source = ref<Payload>()
const name = ref('')
const error = ref('')
const missing = ref(0)
const loading = ref(false)
const drag = ref(false)
const chooser = ref<HTMLInputElement>()
const top = ref<HTMLElement>()
let task: AbortController | undefined
function useDraft(cv: Resume) {
  const text = props.audit
    ? buildLines({
        ...cv,
        name: '',
        email: '',
        city: '',
        phone: '',
        link: '',
        work: cv.work.map((item) => ({ ...item, company: '' })),
        projects: cv.projects.map((item) => ({ ...item, link: '' })),
        edu: cv.edu.map((item) => ({ ...item, school: '' })),
      })
        .map(([, value]) => value)
        .join('\n')
    : prepare(cv).cv
  draftUsed.value = true
  review(text, cv.title)
}
function scrollTop() {
  top.value?.closest('dialog')?.scrollTo(0, 0)
}
function reset() {
  task?.abort()
  task = undefined
  loading.value = false
  original.value = ''
  importingText.value = undefined
  draftUsed.value = false
  source.value = undefined
  missing.value = 0
  error.value = ''
  name.value = ''
  scrollTop()
}
function review(text: string, filename: string) {
  name.value = filename
  original.value = text
  if (props.importing) importingText.value = text
  source.value = props.audit
    ? { cv: redact(text), offer: '', mode: 'audit' }
    : { cv: redact(text), offer: redact(props.offer) }
  scrollTop()
}
function startImport(text: string) {
  importingText.value = original.value || text
  scrollTop()
}
async function open(files: FileList | null) {
  drag.value = false
  if (loading.value || !files?.length) return
  if (files.length !== 1) {
    error.value = 'Selecciona un solo CV.'
    return
  }
  const file = files[0]
  const current = new AbortController()
  task = current
  loading.value = true
  error.value = ''
  const timeout = setTimeout(() => {
    if (current === task) {
      reset()
      error.value =
        'La lectura tardó demasiado. Prueba con un archivo más pequeño o pega el texto.'
    }
  }, 30000)
  try {
    const result = await readResume(file, current.signal)
    if (task !== current) return
    missing.value = result.missing
    review(result.text, file.name)
  } catch (e) {
    if (task === current) error.value = (e as Error).message
  } finally {
    clearTimeout(timeout)
    if (task === current) {
      loading.value = false
      task = undefined
    }
  }
}
function selected(event: Event) {
  const field = event.target as HTMLInputElement
  void open(field.files)
  field.value = ''
}
onBeforeUnmount(() => {
  task?.abort()
  task = undefined
})
</script>
<template>
  <div ref="top" class="uploadReview">
    <template v-if="!source">
      <p v-if="importing">
        Convierte un archivo o texto en una copia editable. Revisa los datos
        antes de guardarlos en Mis CV.
      </p>
      <p v-else-if="audit">
        Descubre qué mejorar en la redacción, los logros, el perfil, la
        organización y la lectura ATS del texto. No necesitas una oferta
        laboral.
      </p>
      <p v-else>
        Compara un currículum que ya tienes con una oferta laboral. Tu CV del
        editor quedará intacto.
      </p>
      <button
        v-if="!importing && current && !loading"
        class="useDraft"
        @click="useDraft(current)"
      >
        <Icon name="file" /><span
          >{{
            JSON.stringify(current) === JSON.stringify(demo())
              ? 'Usar el CV de ejemplo'
              : 'Usar mi CV del editor'
          }}<small>{{ current.title }}</small></span
        ><Icon name="arrow" />
      </button>
      <input
        ref="chooser"
        type="file"
        hidden
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        aria-label="Archivo de CV"
        @change="selected"
      />
      <button
        type="button"
        class="drop"
        :class="{ drag }"
        :disabled="loading"
        @click="chooser?.click()"
        @dragover.prevent="drag = true"
        @dragleave="drag = false"
        @drop.prevent="open($event.dataTransfer?.files ?? null)"
      >
        <Icon name="upload" />
        <strong>{{
          loading ? 'Leyendo el documento…' : 'Seleccionar archivo'
        }}</strong>
        <span>o arrastra tu CV aquí</span>
        <small>PDF con texto o Word (.docx) · Hasta 5 MB</small>
      </button>
      <p v-if="error" role="alert">{{ error }}</p>
      <button v-if="loading" class="link" @click="reset">
        Cancelar lectura
      </button>
      <button v-else class="link" @click="review('', 'Texto pegado')">
        Pegar el texto de mi CV
      </button>
      <p class="help">
        El archivo se lee en tu navegador. Antes de usar la IA podrás revisar
        qué texto se enviará. Leerlo no consume análisis.
      </p>
    </template>
    <template v-else>
      <div class="fileRow">
        <Icon name="file" /><strong>{{ name }}</strong
        ><button class="link" @click="reset">Cambiar</button>
      </div>
      <p v-if="missing" role="alert">
        Páginas sin texto detectable · {{ missing }}. Revisa si falta
        información.
      </p>
      <ImportReview
        v-if="importingText !== undefined"
        :source="importingText"
        @create="$emit('create', $event)"
        @top="scrollTop"
      />
      <CompatibilityPanel
        v-else
        :allow-import="!draftUsed"
        @import-text="startImport"
        :upload="source"
        @dismiss="reset"
        @results="scrollTop"
      />
    </template>
  </div>
</template>
<style scoped>
.useDraft {
  width: 100%;
  text-align: left;
  justify-content: flex-start;
  border: 1px solid var(--border);
  padding: 14px;
  margin: 14px 0;
  color: #4c36af;
}
.useDraft span {
  flex: 1;
  overflow-wrap: anywhere;
  min-width: 0;
}
.useDraft small {
  display: block;
  color: #66647a;
  font-size: 13px;
  font-weight: 400;
  margin-top: 3px;
}
.drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 186px;
  gap: 6px;
  padding: 18px 8px;
  border: 1.5px dashed #b5a4ef;
  border-radius: 14px;
  background: #f8f6ff;
  color: #5635c4;
}
.drop svg {
  width: 30px;
  height: 30px;
  margin-bottom: 7px;
}
.drop strong {
  font-size: 16px;
}
.drop span,
.drop small {
  font-size: 13px;
  font-weight: 400;
  color: #625e76;
}
.drop small {
  margin-top: 7px;
}
.drop:hover,
.drop.drag {
  background: #eee9ff;
  border-color: #6849cf;
}
.uploadReview > .link {
  margin: 16px auto;
  display: block;
}
.uploadReview .help {
  font-size: 13px;
  margin: 16px 0 0;
}
.uploadReview [role='alert'] {
  color: #8a4213;
  background: #fff3de;
  border-radius: 9px;
  padding: 10px;
}
.fileRow {
  display: flex;
  gap: 9px;
  align-items: center;
  font-size: 14px;
}
.fileRow strong {
  overflow-wrap: anywhere;
  flex: 1;
}
.fileRow svg {
  color: var(--violet);
  flex: none;
}
</style>
