import { isRewrite, verifyRewrite, type RewriteInput } from './rewrite'
import { verifyAudit, type AuditItem } from './audit'
import { verify, type Finding, type Payload } from './compatibility'
const prefix = 'formacv.analysis.v1.'
const ttl = 86400000
const bytes = (s: string) => new TextEncoder().encode(s)
const binary = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const serialize = (b: Uint8Array) =>
  btoa(Array.from(b, (n) => String.fromCharCode(n)).join(''))
async function digest(s: string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(s)))
}
export async function cacheKey(input: Payload | RewriteInput) {
  const data = JSON.stringify(
    isRewrite(input.mode)
      ? ['rewrite-v1', input.mode, input.cv]
      : input.mode === 'audit'
        ? ['audit-v1', input.cv, '']
        : [input.cv, input.offer],
  )
  const name = prefix + serialize(await digest('id:' + data))
  const key = await crypto.subtle.importKey(
    'raw',
    await digest('key:' + data),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
  return { name, key }
}
type Key = Awaited<ReturnType<typeof cacheKey>>
export function pruneCache(clear = false) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const name = localStorage.key(i)
      if (!name?.startsWith(prefix)) continue
      try {
        if (
          !clear &&
          JSON.parse(localStorage.getItem(name) ?? 'null')?.expires > Date.now()
        )
          continue
      } catch {}
      localStorage.removeItem(name)
    }
  } catch {}
}
export function readCache(
  key: Key,
  input: Payload,
): Promise<Finding[] | AuditItem[] | undefined>
export function readCache(
  key: Key,
  input: RewriteInput,
): Promise<string[] | undefined>
export async function readCache(
  { name, key }: Key,
  input: Payload | RewriteInput,
) {
  try {
    const raw = localStorage.getItem(name)
    if (!raw) return
    const data = JSON.parse(raw)
    if (!(data.expires > Date.now())) {
      localStorage.removeItem(name)
      return
    }
    const decoded = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: binary(data.iv),
        additionalData: bytes(String(data.expires)),
      },
      key,
      binary(data.value),
    )
    const report = JSON.parse(new TextDecoder().decode(decoded))
    if (isRewrite(input.mode)) return verifyRewrite(report, input.cv)
    const items =
      input.mode === 'audit'
        ? verifyAudit(report, input.cv)
        : verify(report, input as Payload)
    if (items.length) return items
  } catch {
    return
  }
}
export async function writeCache(
  { name, key }: Key,
  items: Finding[] | AuditItem[] | string[],
) {
  try {
    if (!items.length) return false
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const expires = Date.now() + ttl
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: bytes(String(expires)) },
      key,
      bytes(JSON.stringify({ items })),
    )
    pruneCache()
    localStorage.setItem(
      name,
      JSON.stringify({
        expires,
        iv: serialize(iv),
        value: serialize(new Uint8Array(encrypted)),
      }),
    )
    return true
  } catch {
    return false
  }
}
