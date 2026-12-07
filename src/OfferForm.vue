<script setup lang="ts">
import { computed, ref } from 'vue'
import { baseId, tailor, type Portfolio, type Version } from './portfolio'
const props = defineProps<{ book: Portfolio }>()
const emit = defineEmits<{ create: [v: Version] }>()
const sourceId = ref(props.book.active)
const title = ref('')
const job = ref('')
const source = computed(() =>
  props.book.items.find((v) => v.id === sourceId.value)!,
)
function example() {
  title.value = 'Frontend · Ejemplo'
  job.value =
    'Se requiere experiencia con React y TypeScript. Se valoran Jest, Git, SQL y accesibilidad web.'
}
function submit() {
  if (!title.value.trim() || !job.value.trim()) return
  emit('create', tailor(source.value.cv, title.value, job.value))
}
</script>
<template>
  <form @submit.prevent="submit">
    <p>
      Crea una copia para esta postulación. Los cambios que hagas aquí no
      afectarán al original.
    </p>
    <label v-if="book.items.length > 1"
      >Copiar desde
      <select v-model="sourceId">
        <option v-for="v in book.items" :key="v.id" :value="v.id">
          {{ v.id === baseId ? 'CV base · ' : '' }}{{ v.cv.title }}
        </option>
      </select>
    </label>
    <label
      >Nombre de la postulación<input
        v-model="title"
        required
        maxlength="80"
        placeholder="Ej. Frontend Vue · Banco Andes"
    /></label>
    <label
      >Descripción de la oferta<textarea
        v-model="job"
        required
        rows="6"
        placeholder="Pega aquí las responsabilidades y los requisitos del cargo"
      ></textarea>
    </label>
    <button class="link" type="button" @click="example">
      Probar con una oferta de ejemplo
    </button>
    <p v-if="source.cv.demo" class="help">
      El CV de origen contiene datos de ejemplo. Revísalos antes de postular.
    </p>
    <button
      type="submit"
      class="primary submit"
      :disabled="!title.trim() || !job.trim()"
    >
      Crear versión y comparar
    </button>
  </form>
</template>
