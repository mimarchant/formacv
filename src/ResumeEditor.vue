<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { sections, type Resume } from './defaults'
import Icon from './Icon.vue'
import RewriteButton from './RewriteButton.vue'

const cv = defineModel<Resume>({ required: true })
defineProps<{ complete: boolean[]; name: string; reviewing?: boolean }>()
defineEmits<{ reset: [] }>()
const selected = ref<number | null>(0)
const root = ref<HTMLElement>()
async function openSection(i: number) {
  selected.value = i
  await nextTick()
  const section = root.value?.querySelectorAll<HTMLElement>('.section')[i]
  if (!section) return
  const field = section.querySelector<HTMLElement>('input,textarea,.add')
  field?.focus({ preventScroll: true })
  // Desde Revisión ATS, espera a que la sección tenga su altura final.
  const panel = section.querySelector('.sectionPanel')
  await Promise.allSettled(panel?.getAnimations().map((a) => a.finished) ?? [])
  if (selected.value === i && field === document.activeElement)
    field?.scrollIntoView({ block: 'nearest' })
}
defineExpose({ openSection })
const personal = [
  ['name', 'Nombre completo', 'Nombre y apellidos'],
  ['role', 'Cargo profesional', 'Ej. Desarrollador Frontend'],
  ['email', 'Correo electrónico', 'nombre@correo.cl'],
  ['phone', 'Teléfono', '+56 9 …'],
  ['city', 'Ubicación', 'Ciudad, país'],
  ['link', 'LinkedIn o portafolio', 'URL de tu perfil'],
] as const
const prompts = {
  summary: 'Menciona tu especialidad, experiencia y un logro concreto.',
  skills: 'Separa las habilidades con comas.',
  langs: 'Ej. Inglés B2',
  extra: 'Nombre, institución y año. Uno por línea.',
}
function move<T>(items: T[], i: number) {
  if (i > 0) items.splice(i - 1, 0, ...items.splice(i, 1))
}
function remove(items: unknown[], i: number) {
  if (window.confirm('¿Eliminar esta entrada del currículum?'))
    items.splice(i, 1)
}
</script>

<template>
  <div :id="reviewing ? 'importEditor' : 'editor'" ref="root">
    <div class="intro">
      <h1>{{ name }}</h1>
      <button
        v-if="cv.demo"
        class="link"
        title="Borrar datos de ejemplo"
        @click="$emit('reset')"
      >
        <Icon name="undo" />Borrar ejemplo
      </button>
    </div>
    <section
      v-for="([icon, title, key], i) in sections"
      :key="key"
      class="section"
      :class="{ open: selected === i }"
    >
      <button
        class="sectionTitle"
        :aria-expanded="selected === i"
        :aria-controls="(reviewing ? 'import-fields-' : 'fields-') + key"
        @click="selected = selected === i ? null : i"
      >
        <i class="ico"><Icon :name="icon" /></i>{{ title }}
        <span class="space"></span>
        <i v-if="complete[i]" class="done" aria-label="Completo"
          ><Icon name="tick"
        /></i>
        <i class="chev"><Icon name="chev" /></i>
      </button>
      <div
        class="sectionPanel"
        :id="(reviewing ? 'import-fields-' : 'fields-') + key"
        :inert="selected !== i"
      >
        <div class="sectionContent">
          <div v-if="key === 'name'" class="fields">
            <label
              v-for="([field, label, hint], n) in personal"
              :key="field"
              :class="{ full: n < 2 }"
            >
              {{ label
              }}<span class="control"
                ><Icon
                  v-if="n > 1"
                  :name="['', '', 'mail', 'phone', 'pin', 'link'][n]" /><input
                  v-model="cv[field]"
                  :placeholder="hint"
                  :type="
                    field === 'email'
                      ? 'email'
                      : field === 'phone'
                        ? 'tel'
                        : 'text'
                  "
              /></span>
            </label>
          </div>
          <template v-else-if="key === 'work' || key === 'edu'">
            <div v-for="(item, n) in cv[key]" :key="n" class="fields">
              <div class="full row">
                <strong
                  >{{ key === 'work' ? 'Experiencia' : 'Estudio' }}
                  {{ n + 1 }}</strong
                >
                <div class="row">
                  <button v-if="n > 0" @click="move<unknown>(cv[key], n)">
                    Subir
                  </button>
                  <button class="danger" @click="remove(cv[key], n)">
                    Eliminar
                  </button>
                </div>
              </div>
              <template v-if="'company' in item">
                <label class="full">Cargo<input v-model="item.role" /></label>
                <label>Empresa<input v-model="item.company" /></label>
              </template>
              <template v-else>
                <label class="full"
                  >Título o programa<input v-model="item.degree"
                /></label>
                <label>Institución<input v-model="item.school" /></label>
              </template>
              <label
                >Periodo<input
                  v-model="item.dates"
                  placeholder="Mar 2022 – Actualidad"
              /></label>
              <label v-if="'body' in item" class="full"
                >Logros y responsabilidades
                <textarea
                  v-model="item.body"
                  rows="5"
                  placeholder="Un logro por línea. Explica qué hiciste, cómo y con qué resultado."
                ></textarea>
              </label>
              <RewriteButton
                v-if="!reviewing && 'body' in item && item.body.trim()"
                mode="experience"
                v-model="item.body"
              />
            </div>
            <button
              v-if="key === 'work'"
              class="add"
              @click="
                cv.work.push({ role: '', company: '', dates: '', body: '' })
              "
            >
              + Agregar experiencia
            </button>
            <button
              v-else
              class="add"
              @click="cv.edu.push({ school: '', degree: '', dates: '' })"
            >
              + Agregar estudios
            </button>
          </template>
          <template v-else-if="key === 'projects'">
            <div v-for="(item, n) in cv.projects" :key="n" class="fields">
              <div class="full row">
                <strong>Proyecto {{ n + 1 }}</strong>
                <div class="row">
                  <button v-if="n > 0" @click="move(cv.projects, n)">
                    Subir
                  </button>
                  <button class="danger" @click="remove(cv.projects, n)">
                    Eliminar
                  </button>
                </div>
              </div>
              <label class="full"
                >Nombre del proyecto<input v-model="item.name"
              /></label>
              <label class="full"
                >Tecnologías o herramientas<input
                  v-model="item.tech"
                  placeholder="Ej. Vue, TypeScript, PostgreSQL"
              /></label>
              <label
                >Enlace<input v-model="item.link" placeholder="Opcional"
              /></label>
              <label
                >Periodo<input v-model="item.dates" placeholder="Opcional"
              /></label>
              <label class="full"
                >Descripción
                <textarea
                  v-model="item.body"
                  rows="4"
                  placeholder="Qué resuelve, qué hiciste y con qué resultado. Una idea por línea."
                ></textarea>
              </label>
              <RewriteButton
                v-if="!reviewing && item.body.trim()"
                mode="experience"
                v-model="item.body"
              />
            </div>
            <button
              class="add"
              @click="
                cv.projects.push({
                  name: '',
                  tech: '',
                  dates: '',
                  link: '',
                  body: '',
                })
              "
            >
              + Agregar proyecto
            </button>
          </template>
          <div v-else class="fields">
            <label class="full"
              >{{ title }}
              <textarea
                v-model="cv[key]"
                :rows="key === 'summary' ? 6 : 4"
                :placeholder="prompts[key]"
              ></textarea>
            </label>
            <RewriteButton
              v-if="!reviewing && key === 'summary' && cv.summary.trim()"
              mode="summary"
              v-model="cv.summary"
            />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sectionPanel {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
}
.sectionContent {
  min-height: 0;
  overflow: hidden;
}
.open .sectionPanel {
  grid-template-rows: 1fr;
  opacity: 1;
}
@media (prefers-reduced-motion: no-preference) {
  .sectionPanel {
    transition:
      grid-template-rows 280ms cubic-bezier(0.4, 0, 0.2, 1),
      opacity 180ms ease;
  }
  .sectionTitle .chev {
    transition:
      transform 280ms ease,
      color 180ms ease;
  }
  .section {
    transition:
      border-color 200ms ease,
      box-shadow 200ms ease;
  }
  .sectionTitle .ico {
    transition:
      background-color 180ms ease,
      color 180ms ease;
  }
}
</style>
