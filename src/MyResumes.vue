<script setup lang="ts">
import { ref } from 'vue'
import {
  baseId,
  stages,
  backup,
  parseResume,
  version,
  type Version,
  type Portfolio,
} from './portfolio'
import { blank } from './defaults'
import Icon from './Icon.vue'
const book = defineModel<Portfolio>({ required: true })
const emit = defineEmits<{
  select: [id: string]
  create: [v: Version]
  adapt: []
}>()
const removing = ref('')
const error = ref('')
async function importFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  error.value = ''
  try {
    if (file.size > 5000000) throw Error()
    const data = JSON.parse(await file.text())
    if (data.format !== 'formacv/1') throw Error()
    emit('create', version(parseResume(data.cv)))
  } catch {
    error.value = 'Selecciona un respaldo JSON de FormaCV de hasta 5 MB.'
  } finally {
    input.value = ''
  }
}
function remove(id: string) {
  if (id === baseId || removing.value !== id) return
  if (book.value.active === id) book.value.active = baseId
  book.value.items = book.value.items.filter((v) => v.id !== id)
  removing.value = ''
}
</script>
<template>
  <p>
    Cada versión conserva su propio contenido, diseño y oferta en este
    navegador.
  </p>
  <div class="library-actions">
    <button class="primary" @click="emit('adapt')">
      <Icon name="target" />Adaptar a una oferta
    </button>
    <button
      class="outlined"
      @click="
        emit('create', version({ ...blank(), title: 'Nuevo currículum' }))
      "
    >
      Crear en blanco
    </button>
  </div>
  <div
    v-for="item in book.items"
    :key="item.id"
    class="version"
    :class="{ current: item.id === book.active }"
  >
    <div class="row">
      <button class="versionName" @click="emit('select', item.id)">
        <span
          >{{
            item.id === baseId
              ? 'CV base'
              : item.cv.job.trim()
                ? 'Postulación'
                : 'Currículum'
          }}{{ item.id === book.active ? ' · En edición' : '' }}</span
        >
        <strong>{{ item.cv.title }}</strong>
      </button>
      <select
        v-if="item.id !== baseId && item.cv.job.trim()"
        v-model="item.stage"
        :aria-label="'Estado de ' + item.cv.title"
      >
        <option v-for="stage in stages" :key="stage">{{ stage }}</option>
      </select>
    </div>
    <div class="row small">
      <button class="link" @click="emit('select', item.id)">Abrir</button>
      <button
        @click="
          emit(
            'create',
            version({
              ...parseResume(item.cv),
              title: item.cv.title + ' (copia)',
            }),
          )
        "
      >
        Duplicar
      </button>
      <button @click="backup(item.cv)">Respaldar</button>
      <button
        v-if="item.id !== baseId"
        class="danger"
        @click="removing = item.id"
      >
        Eliminar
      </button>
    </div>
    <div v-if="removing === item.id" class="deletion">
      <p>
        ¿Eliminar esta versión y su oferta? Esta acción no se puede deshacer.
      </p>
      <div class="row">
        <button @click="removing = ''">Cancelar</button
        ><button class="danger" @click="remove(item.id)">
          Confirmar eliminación
        </button>
      </div>
    </div>
  </div>
  <p class="help">
    El respaldo JSON incluye los datos personales y la oferta de esa versión.
    Guárdalo en un lugar privado. Al importar se crea una copia.
  </p>
  <label class="import"
    >Importar respaldo de FormaCV<input
      type="file"
      accept=".json,application/json"
      @change="importFile"
  /></label>
  <p v-if="error" role="alert">{{ error }}</p>
</template>
