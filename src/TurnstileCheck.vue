<script lang="ts">
type Widget = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: Widget
  }
}
let loader: Promise<void> | undefined
function loadWidget() {
  if (window.turnstile) return Promise.resolve()
  if (loader) return loader
  const script = document.createElement('script')
  script.src =
    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  script.async = true
  loader = new Promise<void>((resolve, reject) => {
    const fail = () => {
      script.remove()
      loader = undefined
      reject(Error('Turnstile'))
    }
    script.onerror = fail
    script.onload = () => (window.turnstile ? resolve() : fail())
    document.head.append(script)
  })
  return loader
}
</script>
<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
const emit = defineEmits<{ token: [value: string] }>()
const el = ref<HTMLElement>()
const failed = ref(false)
let id: string | undefined
let timer: ReturnType<typeof setTimeout>
let generation = 0
function dispose() {
  generation++
  clearTimeout(timer)
  if (id !== undefined) window.turnstile?.remove(id)
  id = undefined
}
async function start() {
  dispose()
  const current = generation
  emit('token', '')
  failed.value = false
  function fail() {
    if (current !== generation) return
    failed.value = true
    emit('token', '')
  }
  timer = setTimeout(fail, 30000)
  try {
    const init = async () => {
      const res = await fetch('/api/compatibilidad', {
        headers: { 'X-FormaCV': 'session' },
        credentials: 'same-origin',
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      })
      if (!res.ok || !(await res.json()).ready) throw Error('Sesión')
    }
    await Promise.all([
      loadWidget(),
      navigator.locks
        ? navigator.locks.request('formacv-session', init)
        : init(),
    ])
    if (current !== generation || !el.value) return
    clearTimeout(timer)
    id = window.turnstile!.render(el.value, {
      sitekey: '0x4AAAAAAGjeP4L3zLL-mu-k',
      action: 'analizar_cv',
      language: 'es',
      theme: 'light',
      size: 'compact',
      callback: (token: string) => {
        if (current === generation) {
          failed.value = false
          emit('token', token)
        }
      },
      'expired-callback': () => {
        if (current === generation) emit('token', '')
      },
      'error-callback': fail,
      'timeout-callback': fail,
      'refresh-expired': 'auto',
    })
  } catch {
    fail()
  }
}
onMounted(start)
onBeforeUnmount(dispose)
</script>
<template>
  <div ref="el" class="verification"></div>
  <p v-if="failed" role="alert">
    No se pudo completar la verificación de Cloudflare.
    <button type="button" class="link" @click="start">Reintentar</button>
  </p>
</template>
<style scoped>
.verification {
  min-height: 140px;
  margin: 12px auto;
  display: flex;
  justify-content: center;
}
</style>
