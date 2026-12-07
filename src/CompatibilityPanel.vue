<script setup lang="ts">
import { pasteResumeText } from './resumeText'
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import AuditResults from './AuditResults.vue'
import { verifyAudit, type AuditItem } from './audit'
import type { Resume } from './defaults'
import TurnstileCheck from './TurnstileCheck.vue'
import { cacheKey, pruneCache, readCache, writeCache } from './reportCache'
import Icon from './Icon.vue'
import {
  assess,
  prepare,
  issue,
  verify,
  cvLimit,
  offerLimit,
  type Finding,
  type Payload,
} from './compatibility'
const props = defineProps<
  | { cv: Resume; upload?: never; allowImport?: never }
  | { upload: Payload; cv?: never; allowImport?: boolean }
>()
const emit = defineEmits<{
  dismiss: []
  results: []
  importText: [text: string]
}>()
const source = computed(() => props.upload ?? prepare(props.cv!))
const draft = ref({ ...source.value })
const audit = computed(() => source.value.mode === 'audit')
const report = ref<Finding[] | AuditItem[]>()
const reportText = ref('')
const findings = computed(() =>
  audit.value ? [] : ((report.value ?? []) as Finding[]),
)
const rows = computed(() =>
  audit.value ? ((report.value ?? []) as AuditItem[]) : [],
)
const summary = computed(() => assess(findings.value))
const reviewing = ref(!!props.upload)
watch(report, (value) => {
  if (value) emit('results')
})
const busy = ref(false)
const error = ref('')
const labels = {
  cumple: 'Cumple',
  parcial: 'Parcial',
  ausente: 'Sin evidencia',
}
const problem = computed(() => issue(draft.value))
const token = ref('')
const widget = ref(0)
const cached = ref(false)
const saved = ref(true)
const available = ref(false)
const checking = ref(false)
const remaining = ref<number>()
const resetAt = ref(0)
const resetTime = computed(() =>
  new Date(resetAt.value).toLocaleString('es-CL', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }),
)
pruneCache()
watch(
  [reviewing, () => JSON.stringify(draft.value)],
  async ([open], _, onCleanup) => {
    let active = true
    onCleanup(() => {
      active = false
    })
    available.value = false
    checking.value = false
    error.value = ''
    if (!open || problem.value) return
    checking.value = true
    const input = { ...draft.value }
    try {
      const found = await readCache(await cacheKey(input), input)
      if (active) available.value = !!found
    } catch {
    } finally {
      if (active) checking.value = false
    }
  },
  { immediate: true },
)
function forget() {
  pruneCache(true)
  report.value = undefined
  reviewing.value = !!props.upload
  cached.value = false
}
let controller: AbortController | undefined
function cancel() {
  token.value = ''
  controller?.abort()
  controller = undefined
  busy.value = false
  reviewing.value = false
  error.value = ''
  if (!props.upload) draft.value = { ...source.value }
}
watch(
  () => JSON.stringify(source.value),
  () => {
    cancel()
    report.value = undefined
  },
)
onBeforeUnmount(cancel)
async function run() {
  if (checking.value || busy.value || problem.value) return
  const text = JSON.stringify(draft.value)
  const go = () => {
    if (reviewing.value && text === JSON.stringify(draft.value))
      return analyze()
  }
  if (navigator.locks) await navigator.locks.request('formacv-analysis', go)
  else await go()
}
async function analyze() {
  if (busy.value || problem.value) return
  const task = new AbortController()
  controller = task
  busy.value = true
  error.value = ''
  const payload = { ...draft.value }
  const timer = setTimeout(() => task.abort(), 60000)
  try {
    const key = await cacheKey(payload)
    const hit = await readCache(key, payload)
    if (controller !== task) return
    if (hit) {
      reportText.value = payload.cv
      report.value = hit
      cached.value = true
      saved.value = true
      remaining.value = undefined
      reviewing.value = false
      return
    }
    if (!token.value) {
      available.value = false
      error.value = 'Completa la verificación para iniciar un nuevo análisis.'
      return
    }
    const result = await fetch('/api/compatibilidad', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, token: token.value }),
      signal: task.signal,
      credentials: 'same-origin',
      redirect: 'error',
    })
    if (controller !== task) return
    if (
      !result.ok ||
      !result.headers.get('content-type')?.includes('application/json')
    ) {
      if (result.status === 429) {
        resetAt.value = (await result.json()).resetAt
        error.value =
          'Se alcanzó el límite diario del navegador o la red. Se renueva el ' +
          resetTime.value +
          '. Todavía puedes abrir informes guardados.'
      } else if (result.status === 403)
        error.value =
          'La verificación falló. Habilita las cookies de este sitio y vuelve a verificar.'
      else if (result.status === 502)
        error.value =
          'No pudimos comprobar las citas del análisis. Revisa el texto e inténtalo de nuevo.'
      else
        error.value =
          'La IA no está disponible ahora. Puedes seguir usando la comparación local.'
      return
    }
    const data = await result.json()
    const items = audit.value
      ? verifyAudit(data, payload.cv)
      : verify(data, payload)
    if (controller !== task) return
    if (!items.length) {
      error.value =
        'No se identificaron requisitos profesionales. Agrega las responsabilidades o requisitos del cargo.'
      return
    }
    const stored = await writeCache(key, items)
    if (controller !== task) return
    remaining.value = data.remaining ?? undefined
    resetAt.value = data.resetAt
    cached.value = false
    saved.value = stored
    reportText.value = payload.cv
    report.value = items
    reviewing.value = false
  } catch {
    if (controller === task)
      error.value = task.signal.aborted
        ? 'El análisis tardó demasiado. Intenta nuevamente.'
        : 'No se pudo obtener un informe verificable. Revisa tu conexión y vuelve a intentarlo.'
  } finally {
    clearTimeout(timer)
    if (controller === task) {
      token.value = ''
      widget.value++
      busy.value = false
      controller = undefined
    }
  }
}
</script>
<template>
  <section
    class="agent"
    :aria-label="audit ? 'Evaluación con IA' : 'Compatibilidad con IA'"
  >
    <div class="agentTop" v-if="!audit">
      <Icon name="target" />
      <h2>Compatibilidad con IA</h2>
    </div>
    <template v-if="!reviewing && !report">
      <p>
        Compara lo que pide la oferta con tu experiencia. Descubre qué
        requisitos puedes respaldar y cuáles conviene aclarar.
      </p>
      <p v-if="!source.offer" class="help">
        Pega la descripción del cargo en «Oferta y palabras clave» para
        comenzar.
      </p>
      <button v-else class="primary" @click="reviewing = true">
        Revisar datos para el análisis
      </button>
    </template>
    <form v-if="reviewing" @submit.prevent="run">
      <p v-if="audit">
        Revisa el texto y elimina cualquier dato privado. Al confirmar, se
        enviará solo este texto a Cloudflare Workers AI para evaluar cinco áreas
        de tu CV.
      </p>
      <p v-else-if="upload">
        Revisa el orden del texto y elimina nombres, datos de contacto y
        cualquier información privada. Solo se enviarán los dos textos que ves
        aquí a Cloudflare Workers AI cuando confirmes.
      </p>
      <p v-else>
        Solo enviaremos estos dos textos a Cloudflare Workers AI. Omitimos los
        campos de contacto, nombre, empresas e instituciones. Revisa si quedan
        datos personales en el texto libre y quítalos antes de enviar.
      </p>
      <p class="help">
        La evaluación, la comparación y la reescritura comparten 3 usos por
        navegador al día, con un máximo de 9 por red. La cuota se renueva a las
        00:00 UTC. Guardamos el informe en este navegador durante 24 horas para
        reutilizarlo si el texto coincide.
      </p>
      <label v-if="!audit"
        >Oferta · {{ draft.offer.length }} / {{ offerLimit
        }}<textarea
          v-model="draft.offer"
          placeholder="Pega aquí la descripción y los requisitos del cargo"
          rows="4"
          :disabled="busy"
        />
      </label>
      <label
        >Texto del CV · {{ draft.cv.length }} / {{ cvLimit
        }}<textarea
          v-model="draft.cv"
          @paste="pasteResumeText"
          placeholder="Pega o corrige el texto de tu CV"
          :rows="upload ? 9 : 6"
          :disabled="busy"
        />
      </label>
      <p v-if="available" class="help" role="status">
        Ya tienes este informe. Abrirlo no envía tus textos ni consume un
        análisis.
      </p>
      <TurnstileCheck
        v-if="!problem && !available && (!checking || token)"
        :key="widget"
        @token="token = $event"
      />
      <p
        v-if="
          (problem &&
            (!upload ||
              (audit && draft.cv.trim()) ||
              draft.offer.trim() ||
              draft.cv.length > cvLimit)) ||
          error
        "
        role="alert"
      >
        {{ problem || error }}
      </p>
      <div class="actions">
        <button
          class="primary"
          type="submit"
          :disabled="busy || !!problem || checking || (!available && !token)"
        >
          {{
            busy
              ? audit
                ? 'Evaluando tu CV…'
                : 'Analizando requisitos…'
              : checking
                ? 'Buscando informe…'
                : available
                  ? 'Abrir informe guardado'
                  : audit
                    ? 'Enviar y evaluar mi CV'
                    : 'Enviar y analizar con IA'
          }}</button><button
          class="link"
          type="button"
          @click="upload && !report ? emit('dismiss') : cancel()"
        >
          Cancelar
        </button>
      </div>
    </form>
    <template v-else-if="report">
      <p class="help" role="status" v-if="cached">
        Informe guardado · No consumiste otro análisis.
      </p>
      <p class="help" role="status" v-else-if="remaining !== undefined">
        Análisis disponibles en este navegador {{ remaining }} de 3 · Se
        renuevan el {{ resetTime }}
      </p>
      <p v-if="!saved" class="help">
        No se pudo guardar este informe. Si vuelves a analizar, se usará otro
        cupo.
      </p>
      <AuditResults v-if="audit" :rows="rows" :text="reportText" />
      <template v-else>
        <div class="verdict" role="status">
          <strong>{{ summary.score }}<small>/100</small></strong>
          <div>
            <b>{{ summary.verdict }}</b><small
              >{{ findings.filter((i) => i.status === 'cumple').length }} de
              {{ report.length }} requisitos respaldados por completo</small
            >
          </div>
        </div>
        <p v-if="summary.pending" class="warning">
          Hay requisitos excluyentes sin respaldo completo, incluso si el
          puntaje es alto.
        </p>
        <details class="method">
          <summary>Cómo se calcula el puntaje</summary>
          <p>
            Cada requisito excluyente pesa 3, cada obligatorio 2 y los demás 1.
            «Cumple» suma el peso completo, «Parcial» la mitad y «Sin evidencia»
            cero. El resultado se divide por el peso total y se lleva a 100.
          </p>
        </details>
        <p class="help">
          Estimación sobre el texto enviado. La IA puede omitir o interpretar
          mal requisitos. Revisa las citas antes de editar tu CV.
        </p>
        <article v-for="item in findings" :key="item.requirement">
          <div class="statusLine">
            <span :class="item.status">{{ labels[item.status] }}</span>{{
              item.priority
            }}
          </div>
          <h3>{{ item.requirement }}</h3>
          <blockquote v-if="item.evidence">«{{ item.evidence }}»</blockquote>
          <p>{{ item.advice }}</p>
        </article>
      </template>
      <button
        class="primary"
        v-if="allowImport"
        @click="emit('importText', reportText)"
      >
        <Icon name="pen" />Crear una copia editable
      </button>
      <button class="link" @click="reviewing = true">
        {{
          audit
            ? 'Revisar texto y volver a evaluar'
            : 'Revisar textos y volver a analizar'
        }}
      </button>
      <button
        type="button"
        v-if="saved"
        class="link clearCache"
        @click="forget"
      >
        Borrar informes guardados en este navegador
      </button>
    </template>
  </section>
</template>
<style scoped>
.clearCache {
  margin-top: 14px;
  text-align: left;
}
.agent {
  border: 1px solid #d9d0f9;
  border-radius: 16px;
  padding: 18px;
  margin: 18px 0;
  background: linear-gradient(135deg, #f2efff, white 360px);
  overflow-wrap: anywhere;
}
.agentTop,
.actions,
.verdict,
.statusLine {
  display: flex;
  align-items: center;
  gap: 10px;
}
.agentTop {
  color: #5335bd;
}
.agent h2 {
  font-size: 17px;
  letter-spacing: -0.3px;
  margin: 0;
}
.agent p {
  font-size: 14px;
  color: #49465d;
  line-height: 1.55;
  margin: 10px 0 14px;
}
.agent .help,
.agent .method p {
  font-size: 13px;
}
.agent .primary {
  width: 100%;
  white-space: normal;
  height: auto;
  min-height: 42px;
}
.agent label {
  display: block;
  margin: 12px 0;
}
.agent textarea {
  background: white;
  font-size: 14px;
  line-height: 1.45;
}
.actions {
  flex-wrap: wrap;
  margin-top: 14px;
}
.actions .primary {
  flex: 1;
  min-width: 175px;
}
.agent [role='alert'],
.agent .warning {
  color: #8a4213;
  background: #fff3de;
  border-radius: 9px;
  padding: 10px;
}
.verdict {
  margin: 18px 0;
  gap: 14px;
}
.verdict strong {
  font-size: 34px;
  letter-spacing: -1px;
  color: #4d31b2;
}
.verdict small {
  font-size: 12px;
  color: #656278;
  letter-spacing: 0;
}
.verdict div small {
  display: block;
  margin-top: 5px;
}
.method summary,
.agent .link {
  color: #583ac4;
  font-size: 13px;
  cursor: pointer;
  font-weight: 600;
}
.agent article {
  padding: 16px 0;
  border-top: 1px solid #e8e5f1;
}
.statusLine {
  font-size: 12px;
  text-transform: capitalize;
  color: #625f74;
}
.statusLine span {
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
  text-transform: none;
}
.cumple {
  background: #e1f7ef;
  color: #11684b;
}
.parcial {
  background: #fff1d9;
  color: #894209;
}
.ausente {
  background: #feebee;
  color: #a32b49;
}
.agent h3 {
  margin: 9px 0;
  font-size: 15px;
}
.agent blockquote {
  margin: 8px 0;
  border-left: 3px solid #bfb0fe;
  padding: 3px 0 3px 11px;
  font-size: 13px;
  line-height: 1.5;
  color: #514f65;
}
.agent article p {
  margin-bottom: 0;
}
</style>
