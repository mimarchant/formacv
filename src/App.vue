<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'
import DesignPanel from './DesignPanel.vue'
import { initialDesign } from './design'
import Icon from './Icon.vue'
import ResumeEditor from './ResumeEditor.vue'
import ResumePreview from './ResumePreview.vue'
import AtsReview from './AtsReview.vue'
import { blank, demo, type Resume } from './defaults'
import { buildLines, checks } from './resume'
import { docx } from './docx'

const storageKey = 'formacv.vue.v1'
function load(): Resume {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const parsed = JSON.parse(saved)
      return {
        ...blank(),
        ...parsed,
        design: { ...initialDesign(), ...parsed.design },
      }
    }
  } catch {
    /* El editor también funciona sin almacenamiento. */
  }
  return demo()
}
const cv = ref(load())
const saved = ref(false)
const tabs = ['Contenido', 'Diseño', 'Revisión ATS']
const tab = ref(0)
const editor = ref<InstanceType<typeof ResumeEditor>>()
const wide = ref(false)
const scroll = ref<HTMLElement>()
const lines = computed(() => buildLines(cv.value))
const complete = computed(() => checks(cv.value))
const dialog = ref<HTMLDialogElement>()
const title = ref('')
const modes = {
  options: 'Mi documento',
  rename: 'Nombre del documento',
  download: 'Descargar CV',
  reset: 'Empezar de cero',
  example: 'Cargar ejemplo',
}
const mode = ref<keyof typeof modes>('options')

watch(
  cv,
  (data) => {
    document.title = data.title + ' · FormaCV'
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
      saved.value = true
    } catch {
      saved.value = false
    }
  },
  { deep: true, immediate: true },
)

function show(which: keyof typeof modes) {
  mode.value = which
  title.value = cv.value.title
  if (!dialog.value?.open) dialog.value?.showModal()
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
  cv.value = mode.value === 'example' ? demo() : blank()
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
    <header>
      <div class="brand">
        <img src="/favicon.svg" width="34" height="34" alt="" /><span
          >Forma<strong>CV</strong></span
        >
      </div>
      <button id="rename" @click="show('rename')">
        <span>{{ cv.title }}</span><Icon name="pen" />
      </button>
      <div class="space"></div>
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
          <ResumeEditor
            ref="editor"
            v-show="tab === 0"
            v-model="cv"
            :complete="complete"
            @reset="show('reset')"
          />
          <DesignPanel v-show="tab === 1" v-model="cv.design" />
          <AtsReview
            v-show="tab === 2"
            v-model="cv"
            :complete="complete"
            :lines="lines"
            @edit="editSection"
          />
        </div>
      </section>
      <ResumePreview
        :design="cv.design"
        :lines="lines"
        :wide="wide"
        @toggle="wide = !wide"
      />
    </main>
    <button id="mobile" @click="wide = !wide">
      <Icon :name="wide ? 'pen' : 'eye'" />{{
        wide ? 'Volver al editor' : 'Vista previa'
      }}
    </button>
    <dialog ref="dialog" aria-labelledby="modal-title">
      <div class="row">
        <h2 id="modal-title">{{ modes[mode] }}</h2>
        <button aria-label="Cerrar" @click="dialog?.close()">
          <Icon name="close" />
        </button>
      </div>
      <div id="content">
        <template v-if="mode === 'download'">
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
            Tu borrador se guarda en este navegador. Al borrar los datos del
            sitio perderás los cambios.
          </p>
          <button @click="show('rename')">Cambiar nombre</button>
          <button @click="show('reset')">Empezar de cero</button>
          <button @click="show('example')">Cargar datos de ejemplo</button>
        </template>
        <template v-else-if="mode === 'rename'">
          <label
            >Nombre del archivo<input v-model="title" maxlength="80"
          /></label>
          <button class="primary" @click="rename">Guardar</button>
        </template>
        <template v-else>
          <p>
            Se reemplazará el borrador actual, incluida la oferta. Puedes
            descargarlo antes de continuar.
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
