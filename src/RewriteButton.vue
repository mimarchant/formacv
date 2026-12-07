<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue'
import Icon from './Icon.vue'
import TurnstileCheck from './TurnstileCheck.vue'
import { cacheKey, readCache, writeCache, pruneCache } from './reportCache'
import {
  rewriteIssue,
  verifyRewrite,
  type RewriteMode,
  type RewriteInput,
} from './rewrite'
const props = defineProps<{ mode: RewriteMode }>()
const text = defineModel<string>({ required: true })
const dialog = ref<HTMLDialogElement>()
const input = ref<RewriteInput>()
const undo = ref<{ before: string; after: string }>()
const busy = ref(false),
  checking = ref(false),
  token = ref(''),
  error = ref(''),
  widget = ref(0)
const choices = ref<string[]>([]),
  index = ref(0),
  cached = ref(false),
  remaining = ref<number>(),
  stored = ref(true)
const problem = computed(() => rewriteIssue(input.value?.cv ?? '', ''))
let task: AbortController | undefined
function close() {
  task?.abort()
  task = undefined
  input.value = undefined
  token.value = ''
  busy.value = false
  checking.value = false
  choices.value = []
  cached.value = false
  remaining.value = undefined
  stored.value = true
  index.value = 0
  error.value = ''
}
onBeforeUnmount(close)
async function open() {
  const data: RewriteInput = { mode: props.mode, cv: text.value, offer: '' }
  input.value = data
  const active = input.value
  checking.value = true
  dialog.value?.showModal()
  dialog.value?.scrollTo(0, 0)
  try {
    if (problem.value) return
    pruneCache()
    const hit = await readCache(await cacheKey(data), data)
    if (active === input.value && hit) {
      choices.value = hit
      cached.value = true
    }
  } catch {
  } finally {
    if (active === input.value) checking.value = false
  }
}
async function generate() {
  if (
    !input.value ||
    busy.value ||
    checking.value ||
    problem.value ||
    !token.value
  )
    return
  const data = { ...input.value }
  const controller = new AbortController()
  task = controller
  busy.value = true
  error.value = ''
  const timeout = setTimeout(() => controller.abort(), 60000)
  try {
    const run = async () => {
      if (task !== controller) return
      const key = await cacheKey(data)
      const hit = await readCache(key, data)
      if (task !== controller) return
      if (hit) {
        choices.value = hit
        cached.value = true
        return
      }
      const res = await fetch('/api/compatibilidad', {
        method: 'POST',
        credentials: 'same-origin',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, token: token.value }),
        signal: controller.signal,
      })
      if (task !== controller) return
      if (!res.ok) {
        error.value =
          res.status === 429
            ? 'Se alcanzó el límite diario. Se renueva a las 00:00 UTC.'
            : res.status === 403
              ? 'Verifica tu sesión y vuelve a intentarlo.'
              : res.status === 502
                ? 'No obtuvimos una propuesta válida que conserve las cifras. Revisa el fragmento y vuelve a intentarlo.'
                : 'La IA no está disponible en este momento.'
        return
      }
      const result = await res.json()
      const suggestions = verifyRewrite(result, data.cv)
      const saved = await writeCache(key, suggestions)
      if (task !== controller) return
      stored.value = saved
      remaining.value = result.remaining ?? undefined
      choices.value = suggestions
    }
    if (navigator.locks)
      await navigator.locks.request(
        'formacv-analysis',
        { signal: controller.signal },
        run,
      )
    else await run()
  } catch {
    if (task === controller)
      error.value = 'No se pudo completar la reescritura. Intenta otra vez.'
  } finally {
    clearTimeout(timeout)
    if (task === controller) {
      busy.value = false
      token.value = ''
      widget.value++
      task = undefined
      dialog.value?.scrollTo(0, 0)
    }
  }
}
function apply() {
  if (
    !input.value ||
    text.value !== input.value.cv ||
    !choices.value[index.value]
  )
    return
  undo.value = { before: text.value, after: choices.value[index.value] }
  text.value = undo.value.after
  dialog.value?.close()
}
function restore() {
  if (undo.value?.after === text.value) text.value = undo.value.before
  undo.value = undefined
}
</script>
<template>
  <div class="full rewriteActions">
    <button class="link" type="button" @click="open">
      <Icon name="spark" />Mejorar con IA
    </button>
    <button
      v-if="undo?.after === text"
      type="button"
      class="link"
      @click="restore"
    >
      <Icon name="undo" />Deshacer cambio
    </button>
  </div>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="large fileDialog rewrite"
      aria-label="Mejorar con IA"
      @close="close"
    >
      <div class="row">
        <h2>
          Mejorar
          {{ mode === 'summary' ? 'perfil profesional' : 'experiencia' }} con IA
        </h2>
        <button aria-label="Cerrar" @click="dialog?.close()">
          <Icon name="close" />
        </button>
      </div>
      <template v-if="input">
        <div class="snippet">
          <b>Texto original</b>
          <p>{{ input.cv }}</p>
        </div>
        <template v-if="choices.length">
          <div class="snippet suggestion">
            <div class="row">
              <b><Icon name="spark" />Propuesta de la IA</b
              ><small>{{ index + 1 }} de {{ choices.length }}</small>
            </div>
            <p>{{ choices[index] }}</p>
          </div>
          <p class="help" role="status" v-if="cached">
            Propuesta guardada · No consumiste otro uso.
          </p>
          <p class="help" v-else-if="remaining !== undefined">
            Te quedan {{ remaining }} de 3 usos en este navegador.
          </p>
          <p v-if="!stored">
            No se pudo guardar la propuesta en este navegador.
          </p>
          <p>
            Comprueba que las tareas, tecnologías y resultados reflejen tu
            experiencia antes de aplicar el cambio.
          </p>
          <button
            v-if="choices.length > 1"
            class="link"
            @click="index = (index + 1) % choices.length"
          >
            <Icon name="undo" />Ver otra versión sin gastar cupo
          </button>
          <div class="buttons">
            <button
              class="primary"
              :disabled="input.cv !== text"
              @click="apply"
            >
              <Icon name="tick" />Aplicar sugerencia</button
            ><button @click="dialog?.close()">Descartar</button>
          </div>
        </template>
        <p v-else-if="problem" role="alert">
          {{ problem }} Vuelve al editor para ajustarlo.
        </p>
        <p v-else-if="checking" role="status">Buscando propuestas guardadas…</p>
        <template v-else>
          <p>
            Solo se enviará este fragmento a Cloudflare Workers AI. Quita
            cualquier dato privado en el editor antes de continuar.
          </p>
          <p class="help">
            Recibirás hasta dos alternativas por un uso. Las reescrituras,
            evaluaciones y comparaciones comparten 3 usos al día por navegador y
            9 por red. Las propuestas se guardan localmente durante 24 horas.
          </p>
          <TurnstileCheck v-if="!busy" :key="widget" @token="token = $event" />
          <p v-if="error" role="alert">{{ error }}</p>
          <div class="buttons">
            <button
              class="primary"
              :disabled="busy || !token"
              @click="generate"
            >
              <Icon name="spark" />{{
                busy ? 'Preparando propuestas…' : 'Generar sugerencias'
              }}</button
            ><button @click="dialog?.close()">Cancelar</button>
          </div>
        </template>
      </template>
    </dialog>
  </Teleport>
</template>
<style scoped>
.rewriteActions,
.buttons {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.rewriteActions {
  margin-top: -12px;
  justify-content: space-between;
}
.rewriteActions button {
  font-size: 13px;
}
.snippet {
  border: 1px solid var(--border);
  padding: 16px;
  border-radius: 14px;
  background: #f8f9fc;
  margin-bottom: 14px;
  overflow-wrap: anywhere;
}
.snippet b {
  display: flex;
  gap: 7px;
  font-size: 14px;
  align-items: center;
}
.snippet p {
  white-space: pre-wrap;
  color: #34374a;
  margin: 9px 0 0;
}
.suggestion {
  background: #f7f5ff;
  border-color: #d8cefa;
  color: #583ac0;
}
.buttons {
  margin-top: 16px;
}
.buttons button {
  padding: 12px 16px;
}
[role='alert'] {
  color: #a22b46;
}
</style>
