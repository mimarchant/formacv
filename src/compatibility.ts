import type { Resume } from './defaults'

export const weights = {
  excluyente: 3,
  obligatorio: 2,
  deseable: 1,
  general: 1,
}
export const points = { cumple: 1, parcial: 0.5, ausente: 0 }
export type Finding = {
  requirement: string
  priority: keyof typeof weights
  status: keyof typeof points
  evidence: string
  advice: string
}
export type Payload = { cv: string; offer: string; mode?: 'audit' }
export const cvLimit = 10000,
  offerLimit = 6000

export function redact(text: string) {
  return text
    .replace(/[\w.%+-]+@[\w.-]+\.\w+/g, '[correo]')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, '[enlace]')
    .replace(/(?:\+?\d[\d ()-]{7,}\d)/g, (x) =>
      /^\d{4}\s*-\s*\d{4}$/.test(x) ? x : '[número]',
    )
    .trim()
}
export function prepare(cv: Resume): Payload {
  const lines = [
    cv.role,
    cv.summary,
    ...cv.work.flatMap((j) => [
      [j.role, j.dates].filter(Boolean).join(' · '),
      j.body,
    ]),
    ...cv.projects.flatMap((p) => [
      [p.name, p.tech, p.dates].filter(Boolean).join(' · '),
      p.body,
    ]),
    ...cv.edu.map((e) => [e.degree, e.dates].filter(Boolean).join(' · ')),
    cv.skills,
    cv.langs,
    cv.extra,
  ]
  return {
    cv: redact(lines.filter((s) => s.trim()).join('\n')),
    offer: redact(cv.job),
  }
}
export function issue(p: Payload) {
  if (typeof p?.cv !== 'string' || typeof p?.offer !== 'string')
    return 'Formato no válido.'
  if (p.mode !== undefined && p.mode !== 'audit') return 'Modo no válido.'
  if (p.mode === 'audit' && p.offer !== '')
    return 'La evaluación general solo necesita el CV.'
  if (p.mode !== 'audit' && p.offer.trim().length < 20)
    return 'Agrega una oferta de al menos 20 caracteres.'
  if (p.cv.trim().length < 30)
    return 'Agrega al menos 30 caracteres de experiencia, perfil o habilidades.'
  if (p.offer.length > offerLimit || p.cv.length > cvLimit)
    return 'Acorta el texto que enviarás para respetar los límites.'
  return ''
}
function clean(x: unknown, max: number, optional = false) {
  if (typeof x !== 'string' || x.length > max || (!optional && !x.trim()))
    throw Error('Texto no válido')
  return x.trim()
}
const normalize = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()
export function verify(raw: unknown, input: Payload): Finding[] {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!Array.isArray(data?.items) || data.items.length > 10)
    throw Error('Respuesta no válida')
  const seen = new Set<string>()
  const items: Finding[] = []
  for (const row of data.items) {
    const requirement = clean(row.requirement, 240)
    const key = normalize(requirement)
    if (seen.has(key)) continue
    if (!normalize(input.offer).includes(key))
      throw Error('Requisito no verificable')
    seen.add(key)
    const priority = clean(row.priority, 24) as Finding['priority']
    const status = clean(row.status, 16) as Finding['status']
    if (!Object.hasOwn(weights, priority) || !Object.hasOwn(points, status))
      throw Error('Categoría incorrecta')
    const evidence = status === 'ausente' ? '' : clean(row.evidence, 450)
    if (evidence && !normalize(input.cv).includes(normalize(evidence)))
      throw Error('Cita no verificable')
    items.push({
      requirement,
      priority,
      status,
      evidence,
      advice: clean(row.advice, 400),
    })
  }
  return items.sort(
    (a, b) =>
      weights[b.priority] - weights[a.priority] ||
      points[a.status] - points[b.status],
  )
}
export function assess(items: Finding[]) {
  let total = 0,
    earned = 0
  for (const i of items) {
    total += weights[i.priority]
    earned += weights[i.priority] * points[i.status]
  }
  const score = total ? Math.round((earned / total) * 100) : 0
  const pending = items.filter(
    (i) => i.priority === 'excluyente' && i.status !== 'cumple',
  )
  const mandatory = items.filter(
    (i) => i.priority === 'obligatorio' && i.status !== 'cumple',
  )
  const verdict = !total
    ? 'Sin requisitos identificados'
    : pending.length
      ? 'Revisa los requisitos excluyentes'
      : mandatory.length
        ? 'Falta respaldar requisitos obligatorios'
        : score === 100
          ? 'El CV respalda todos los requisitos analizados'
          : score >= 75
            ? 'Buen ajuste con algunos puntos por aclarar'
            : score >= 40
              ? 'El CV respalda parte de la oferta'
              : 'El CV muestra poca evidencia para esta oferta'
  return { score, verdict, pending: pending.length }
}
