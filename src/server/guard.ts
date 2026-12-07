type Statement = {
  bind(...values: (number | string)[]): Statement
  first<T>(): Promise<T | null>
  run(): Promise<unknown>
}
export type Database = { prepare(sql: string): Statement }
export type Protection = { QUOTAS?: Database; TURNSTILE_SECRET?: string }
const encode = (s: string) => new TextEncoder().encode(s)
async function sign(secret: string, value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const bytes = await crypto.subtle.sign(
    'HMAC',
    key,
    encode('formacv:quota:v1:' + value),
  )
  return Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
}
export const action = 'analizar_cv'
export const limit = 3
const networkLimit = 9
const cookie = '__Host-formacv'
export async function session(request: Request, secret: string) {
  const raw = request.headers
    .get('Cookie')
    ?.split(';')
    .map((v) => v.trim())
    .find((v) => v.startsWith(cookie + '='))
    ?.slice(cookie.length + 1)
  if (!raw || !/^[-a-f0-9]{36}\.[a-f0-9]{64}$/.test(raw)) return
  const [id, signature] = raw.split('.')
  if (signature === (await sign(secret, 'session:' + id))) return id
}
export async function newSession(secret: string) {
  const id = crypto.randomUUID()
  return (
    cookie +
    '=' +
    id +
    '.' +
    (await sign(secret, 'session:' + id)) +
    '; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Strict'
  )
}
export async function challenge(
  token: unknown,
  secret: string,
  hostname: string,
  ip: string,
) {
  if (typeof token !== 'string' || !token.trim() || token.length > 2048)
    return false
  const response = await fetch(
    'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(10000),
    },
  )
  if (!response.ok) throw Error('Turnstile no disponible')
  const data = (await response.json()) as {
    success: boolean
    hostname: string
    action: string
  }
  return (
    data.success === true &&
    data.hostname === hostname &&
    data.action === action
  )
}
export function network(ip: string) {
  if (!ip.includes(':')) return ip
  const [left, right] = ip.split('::')
  const start = left ? left.split(':') : []
  const end = right ? right.split(':') : []
  return [
    ...start,
    ...Array(Math.max(0, 8 - start.length - end.length)).fill('0'),
    ...end,
  ]
    .slice(0, 4)
    .map((x) => parseInt(x, 16).toString(16))
    .join(':')
}
export const schema = [
  'CREATE TABLE IF NOT EXISTS ai_usage (id TEXT PRIMARY KEY, day INTEGER NOT NULL, visitor TEXT NOT NULL, network TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS ai_visitor ON ai_usage(day,visitor)',
  'CREATE INDEX IF NOT EXISTS ai_network ON ai_usage(day,network)',
]
const dayMs = 86400000
let initialized: Promise<void> | undefined
async function init(db: Database) {
  for (const sql of schema) await db.prepare(sql).run()
}
export const reservationSQL = `INSERT INTO ai_usage(id,day,visitor,network)
 SELECT ?1,?2,?3,?4
 WHERE (SELECT count(*) FROM ai_usage WHERE day=?2 AND visitor=?3) < ?5
 AND (SELECT count(*) FROM ai_usage WHERE day=?2 AND network=?4) < ?6
 RETURNING id`
export async function reserve(
  db: Database,
  secret: string,
  visitorId: string,
  ip: string,
  now = Date.now(),
) {
  const day = Math.floor(now / dayMs)
  const visitor = await sign(secret, day + ':browser:' + visitorId)
  const net = await sign(secret, day + ':network:' + network(ip))
  initialized ??= init(db).catch((e) => {
    initialized = undefined
    throw e
  })
  await initialized
  await db.prepare('DELETE FROM ai_usage WHERE day < ?1').bind(day).run()
  const id = crypto.randomUUID()
  const ok = await db
    .prepare(reservationSQL)
    .bind(id, day, visitor, net, limit, networkLimit)
    .first()
  const resetAt = (day + 1) * dayMs
  if (!ok) return { ok: false as const, resetAt }
  return {
    ok: true as const,
    resetAt,
    release: () =>
      db.prepare('DELETE FROM ai_usage WHERE id=?1').bind(id).run(),
    remaining: async () => {
      const row = await db
        .prepare(
          'SELECT count(*) AS used FROM ai_usage WHERE day=?1 AND visitor=?2',
        )
        .bind(day, visitor)
        .first<{ used: number }>()
      return Math.max(0, limit - (row?.used ?? limit))
    },
  }
}
