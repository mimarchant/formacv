import { blank, demo, type Resume } from './defaults'
import { accents, fonts, initialDesign, spacings, templates } from './design'
import { suggest } from './keywords'

export const stages = [
  'Preparando',
  'Enviada',
  'Entrevista',
  'Oferta',
  'Cerrada',
] as const
export type Version = { id: string; cv: Resume; stage: (typeof stages)[number] }
export type Portfolio = { active: string; items: Version[] }
export const storageKey = 'formacv.vue.v2'
export const baseId = 'base'
export const version = (
  cv: Resume,
  id: string = crypto.randomUUID(),
): Version => ({ id, cv, stage: 'Preparando' })

function record(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
export function parseResume(value: unknown): Resume {
  const cv = blank()
  if (!record(value)) throw Error('Formato no válido')
  for (const key of Object.keys(cv) as (keyof Resume)[]) {
    if (
      key === 'design' ||
      key === 'work' ||
      key === 'projects' ||
      key === 'edu' ||
      key === 'demo'
    )
      continue
    const item = value[key]
    if (typeof item !== 'string') throw Error('Falta el campo ' + key)
    cv[key] = item
  }
  for (const key of ['work', 'edu'] as const) {
    const list = value[key]
    const fields =
      key === 'work'
        ? ['role', 'company', 'dates', 'body']
        : ['degree', 'school', 'dates']
    if (
      !Array.isArray(list) ||
      !list.every(
        (x) => record(x) && fields.every((f) => typeof x[f] === 'string'),
      )
    )
      throw Error('Sección no válida')
    if (key === 'work')
      cv.work = list.map(({ role, company, dates, body }) => ({
        role,
        company,
        dates,
        body,
      }))
    else
      cv.edu = list.map(({ degree, school, dates }) => ({
        degree,
        school,
        dates,
      }))
  }
  // Los CV guardados antes de esta sección no tienen el campo.
  if (value.projects !== undefined) {
    const list = value.projects
    const fields = ['name', 'tech', 'dates', 'link', 'body']
    if (
      !Array.isArray(list) ||
      !list.every(
        (x) => record(x) && fields.every((f) => typeof x[f] === 'string'),
      )
    )
      throw Error('Sección no válida')
    cv.projects = list.map(({ name, tech, dates, link, body }) => ({
      name,
      tech,
      dates,
      link,
      body,
    }))
  }
  cv.demo = value.demo === true
  const d = value.design
  if (record(d)) {
    const style = initialDesign()
    style.template =
      (Object.keys(templates).find(
        (k) => k === d.template,
      ) as typeof style.template) || style.template
    style.accent =
      (Object.keys(accents).find(
        (k) => k === d.accent,
      ) as typeof style.accent) || style.accent
    style.font = fonts.find((f) => f === d.font) ?? style.font
    // Los CV anteriores guardaban el espaciado como `compact`.
    style.spacing =
      (Object.keys(spacings).find(
        (k) => k === d.spacing,
      ) as typeof style.spacing) ?? (d.compact === true ? 'compacto' : 'normal')
    cv.design = style
  }
  return cv
}

export function restore(
  current: string | null,
  legacy: string | null,
): Portfolio {
  if (!current)
    return {
      active: baseId,
      items: [
        version(legacy ? parseResume(JSON.parse(legacy)) : demo(), baseId),
      ],
    }
  const data = JSON.parse(current)
  if (!Array.isArray(data?.items)) throw Error('Formato no válido')
  const items: Version[] = data.items.map((v: Version) => {
    if (typeof v.id !== 'string' || !stages.includes(v.stage))
      throw Error('Versión no válida')
    return { id: v.id, stage: v.stage, cv: parseResume(v.cv) }
  })
  if (
    items[0]?.id !== baseId ||
    new Set(items.map((v) => v.id)).size !== items.length
  )
    throw Error('Falta el CV base')
  return {
    items,
    active: items.some((v) => v.id === data.active) ? data.active : baseId,
  }
}

export function tailor(source: Resume, title: string, job: string) {
  const cv = parseResume(source)
  cv.title = title.trim()
  cv.job = job.trim()
  cv.terms = suggest(cv.job)
  return version(cv)
}
export function backup(cv: Resume) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ format: 'formacv/1', cv }, null, 2)], {
      type: 'application/json',
    }),
  )
  a.download =
    (cv.title || 'curriculum').replace(/[\\/:*?"<>|]/g, '-') + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
