<script setup lang="ts">
import {
  computed,
  ref,
  watchEffect,
  watch,
  nextTick,
  defineAsyncComponent,
} from 'vue'
import Landing from './Landing.vue'
import Privacy from './Privacy.vue'
import DesignPanel from './DesignPanel.vue'
import MyResumes from './MyResumes.vue'

import OfferForm from './OfferForm.vue'
import {
  version,
  storageKey,
  restore,
  baseId,
  type Version,
  type Portfolio,
} from './portfolio'
import Icon from './Icon.vue'
import ResumeEditor from './ResumeEditor.vue'
import ResumePreview from './ResumePreview.vue'
import AtsReview from './AtsReview.vue'
import { blank, demo } from './defaults'
import { buildLines, checks } from './resume'
import { docx } from './docx'

const FileReview = defineAsyncComponent(() => import('./FileReview.vue'))
const saved = ref(false)
let recovery = false
let legacyPending = false
function load(): Portfolio {
  try {
    const data = localStorage.getItem(storageKey)
    const legacy = localStorage.getItem('formacv.vue.v1')
    legacyPending = !data && !!legacy
    return restore(data, legacy)
  } catch {
    recovery = true
    return restore(null, null)
  }
}
const book = ref(load())
const current = computed(() =>
  book.value.items.find((v) => v.id === book.value.active)!,
)
const cv = computed({
  get: () => current.value.cv,
  set: (value) => {
    current.value.cv = value
  },
})
const home = ref(location.hash !== '#editor')
const privacy = ref(location.hash === '#privacidad')
const untouched = computed(
  () =>
    book.value.active === baseId &&
    JSON.stringify(cv.value) === JSON.stringify(demo()),
)
watchEffect(() => {
  document.title = privacy.value
    ? 'Privacidad · FormaCV'
    : home.value
      ? 'FormaCV · Crea y evalúa tu currículum con IA'
      : cv.value.title + ' · FormaCV'
})
window.addEventListener('hashchange', () => {
  const next = location.hash !== '#editor'
  const nextPrivacy = location.hash === '#privacidad'
  if (next !== home.value || nextPrivacy !== privacy.value) {
    dialog.value?.close()
    home.value = next
    privacy.value = nextPrivacy
    window.scrollTo(0, 0)
  }
})
function openEditor() {
  if (home.value) {
    home.value = false
    location.hash = 'editor'
    window.scrollTo(0, 0)
  }
}
function startBlank() {
  if (untouched.value) cv.value = blank()
  else if (lines.value.length || cv.value.job || cv.value.terms) {
    create(version({ ...blank(), title: 'Nuevo currículum' }))
    return
  }
  select(book.value.active)
}
function select(id: string, review = false) {
  openEditor()
  book.value.active = id
  wide.value = false
  dialog.value?.close()
  changeTab(review ? 2 : 0)
}
function create(v: Version, review = false) {
  book.value.items.splice(1, 0, v)
  select(v.id, review)
}
const tabs = ['Contenido', 'Diseño', 'Revisión ATS']
const tab = ref(0)
const editor = ref<InstanceType<typeof ResumeEditor>>()
const wide = ref(false)
const scroll = ref<HTMLElement>()
const lines = computed(() =>
  buildLines(cv.value, cv.value.design.spacing === 'ajustado'),
)
const pages = ref(1)
const complete = computed(() => checks(cv.value))
const dialog = ref<HTMLDialogElement>()
const title = ref('')
const modes = {
  versions: 'Mis CV',
  importCV: 'Importar CV al editor',
  upload: 'Comparar con una oferta',
  audit: 'Evaluar mi CV',
  adapt: 'Adaptar a una oferta',
  options: 'Mi documento',
  rename: 'Nombre del documento',
  download: 'Descargar CV',
  reset: 'Empezar de cero',
  example: 'Cargar ejemplo',
}
const mode = ref<keyof typeof modes>('options')

watch(
  book,
  (data) => {
    try {
      if (recovery) return
      localStorage.setItem(storageKey, JSON.stringify(data))
      saved.value = true
      if (legacyPending) {
        legacyPending = false
        localStorage.removeItem('formacv.vue.v1')
      }
    } catch {
      saved.value = false
    }
  },
  { deep: true, immediate: true },
)

function show(which: keyof typeof modes) {
  mode.value = which
  title.value = cv.value.title
  nextTick(() => {
    if (!dialog.value?.open) dialog.value?.showModal()
    dialog.value?.scrollTo(0, 0)
  })
}
async function editSection(index: number) {
  changeTab(0)
  await nextTick()
  editor.value?.openSection(index)
}
function changeTab(value: number) {
  tab.value = value
  scroll.value?.scrollTo(0, 0)
}
function replaceDraft() {
  const next = mode.value === 'example' ? demo() : blank()
  next.title = cv.value.title
  if (book.value.active !== baseId) {
    next.job = cv.value.job
    next.terms = cv.value.terms
  }
  cv.value = next
  dialog.value?.close()
  wide.value = false
  editSection(0)
}
function downloadWord() {
  docx(lines.value, cv.value.title, cv.value.design)
  dialog.value?.close()
}
function rename() {
  cv.value.title = title.value.trim() || 'Mi currículum'
  dialog.value?.close()
}
function printCV() {
  dialog.value?.close()
  nextTick(() => window.print())
}
</script>
<template>
  <div class="workspace" :class="{ wide }">
    <Privacy v-if="privacy" />
    <Landing
      v-else-if="home"
      :resume="!untouched"
      @start="startBlank"
      @show="show"
      @editor="openEditor"
    />
    <template v-else
      ><header>
        <a
          class="brand"
          href="#inicio"
          aria-label="Volver al inicio"
          style="color: inherit; text-decoration: none"
        >
          <img src="/favicon.svg" width="34" height="34" alt="" /><span
            >Forma<strong>CV</strong></span
          >
        </a>
        <button id="rename" @click="show('rename')">
          <span>{{ cv.title }}</span><Icon name="pen" />
        </button>
        <div class="space"></div>
        <button
          class="libraryButton"
          @click="show('versions')"
          aria-label="Mis CV"
        >
          <Icon name="folder" /><span>Mis CV</span
          ><b>{{ book.items.length }}</b>
        </button>
        <span id="saved" role="status"
          ><Icon :name="saved ? 'save' : 'warn'" />{{
            saved ? 'Guardado localmente' : 'Sin guardado local'
          }}</span
        >
        <button
          class="more"
          aria-label="Opciones del documento"
          @click="show('options')"
        >
          <Icon name="more" />
        </button>
        <button
          id="download"
          class="primary"
          :disabled="!lines.length"
          @click="show('download')"
        >
          <Icon name="download" />Descargar CV
        </button>
      </header>
      <main>
        <section id="side">
          <nav aria-label="Editor">
            <button
              v-for="(label, index) in tabs"
              :key="label"
              :aria-pressed="tab === index"
              @click="changeTab(index)"
            >
              <Icon :name="['file', 'design', 'scan'][index]" />{{ label }}
            </button>
          </nav>
          <div id="scroll" ref="scroll">
            <div class="storageWarning" v-if="!saved" role="alert">
              No se guardan los cambios. Descarga un respaldo desde Mis CV antes
              de salir.
            </div>
            <div v-if="tab === 0" class="offerBar">
              <button class="offerLaunch" @click="show('adapt')">
                <i><Icon name="target" /></i
                ><span
                  ><strong>Adaptar a una oferta</strong
                  ><small>Compara tu CV con el cargo, con o sin IA</small></span
                ><Icon name="plus" />
              </button>
              <button class="uploadLaunch" @click="show('importCV')">
                <Icon name="upload" /><span>Importar CV al editor</span
                ><small>PDF · DOCX</small>
              </button>
              <button class="link compareShortcut" @click="show('upload')">
                <Icon name="scan" />Comparar un archivo con una oferta
              </button>
            </div>
            <ResumeEditor
              ref="editor"
              :key="book.active"
              :name="book.active === baseId ? 'Tu currículum' : cv.title"
              v-show="tab === 0"
              v-model="cv"
              :complete="complete"
              @reset="show('reset')"
            />
            <DesignPanel
              v-show="tab === 1"
              v-model="cv.design"
              :pages="pages"
            />
            <AtsReview
              v-show="tab === 2"
              v-model="cv"
              :complete="complete"
              :key="'review' + book.active"
              :is-base="book.active === baseId"
              @adapt="show('adapt')"
              @audit="show('audit')"
              @upload="show('upload')"
              @edit="editSection"
            />
          </div>
        </section>
        <ResumePreview
          :design="cv.design"
          :lines="lines"
          :wide="wide"
          @toggle="wide = !wide"
          @pages="pages = $event"
        />
      </main>
      <button id="mobile" @click="wide = !wide">
        <Icon :name="wide ? 'pen' : 'eye'" />{{
          wide ? 'Volver al editor' : 'Vista previa'
        }}
      </button>
    </template>
    <dialog
      @close="mode = 'options'"
      :class="{
        large:
          mode === 'versions' ||
          mode === 'adapt' ||
          mode === 'importCV' ||
          mode === 'upload' ||
          mode === 'audit',
        fileDialog:
          mode === 'importCV' || mode === 'upload' || mode === 'audit',
      }"
      ref="dialog"
      aria-labelledby="modal-title"
    >
      <div class="row">
        <h2 id="modal-title">{{ modes[mode] }}</h2>
        <button aria-label="Cerrar" @click="dialog?.close()">
          <Icon name="close" />
        </button>
      </div>
      <div id="content">
        <MyResumes
          v-if="mode === 'versions'"
          v-model="book"
          @select="select"
          @create="create"
          @adapt="show('adapt')"
        />
        <FileReview
          v-else-if="
            mode === 'importCV' || mode === 'upload' || mode === 'audit'
          "
          :importing="mode === 'importCV'"
          @create="create"
          :key="mode"
          :audit="mode === 'audit'"
          :offer="mode === 'audit' ? '' : cv.job"
          :current="cv"
        />
        <OfferForm
          v-else-if="mode === 'adapt'"
          :book="book"
          @create="create($event, true)"
        />
        <template v-else-if="mode === 'download'">
          <p v-if="cv.demo">
            Este borrador comenzó con datos de ejemplo. Revisa todas las
            secciones antes de postular.
          </p>
          <p>
            Para obtener un PDF, elige «Guardar como PDF» en el diálogo de
            impresión y desactiva los encabezados y pies de página.
          </p>
          <button class="primary" @click="downloadWord">
            Descargar Word (.docx)
          </button>
          <button @click="printCV">Imprimir o guardar como PDF</button>
        </template>
        <template v-else-if="mode === 'options'">
          <p>
            Esta versión se guarda en tu navegador. Puedes respaldarla desde Mis
            CV.
          </p>
          <button @click="show('rename')">Cambiar nombre</button>
          <button @click="show('reset')">Empezar de cero</button>
          <button @click="show('example')">Cargar datos de ejemplo</button>
          <p class="privacyLink">
            <a href="#privacidad">Cómo tratamos tus datos</a>
          </p>
        </template>
        <template v-else-if="mode === 'rename'">
          <label
            >Nombre del archivo<input v-model="title" maxlength="80"
          /></label>
          <button class="primary" @click="rename">Guardar</button>
        </template>
        <template v-else>
          <p>
            Se reemplazará el contenido de «{{ cv.title }}».
            {{
              book.active === baseId
                ? 'También se borrará su oferta.'
                : 'Se conservará la oferta.'
            }}
            Las demás versiones quedarán intactas.
          </p>
          <button class="danger" @click="replaceDraft">
            {{
              mode === 'example'
                ? 'Reemplazar con el ejemplo'
                : 'Borrar y crear mi CV'
            }}
          </button>
          <button @click="dialog?.close()">Cancelar</button>
        </template>
      </div>
    </dialog>
  </div>
</template>
