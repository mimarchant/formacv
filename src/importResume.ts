import { blank, type Resume } from './defaults'

type Block =
  'header' | 'summary' | 'work' | 'edu' | 'skills' | 'langs' | 'extra' | 'other'
const headings: Record<string, Block> = {
  perfil: 'summary',
  'perfil profesional': 'summary',
  'perfil laboral': 'summary',
  resumen: 'summary',
  'resumen profesional': 'summary',
  'sobre mi': 'summary',
  'acerca de mi': 'summary',
  summary: 'summary',
  'professional summary': 'summary',
  profile: 'summary',
  'objetivo profesional': 'summary',
  experiencia: 'work',
  'experiencia profesional': 'work',
  'experiencia laboral': 'work',
  'historial laboral': 'work',
  experience: 'work',
  'work experience': 'work',
  'professional experience': 'work',
  'employment history': 'work',
  educacion: 'edu',
  formacion: 'edu',
  'formacion academica': 'edu',
  'antecedentes academicos': 'edu',
  estudios: 'edu',
  education: 'edu',
  habilidades: 'skills',
  'habilidades tecnicas': 'skills',
  competencias: 'skills',
  'competencias tecnicas': 'skills',
  tecnologias: 'skills',
  herramientas: 'skills',
  skills: 'skills',
  'technical skills': 'skills',
  idiomas: 'langs',
  languages: 'langs',
  certificaciones: 'extra',
  cursos: 'extra',
  'certificaciones y cursos': 'extra',
  'cursos y certificaciones': 'extra',
  certifications: 'extra',
  'datos personales': 'header',
  contacto: 'header',
  contact: 'header',
  proyectos: 'other',
  projects: 'other',
  referencias: 'other',
  intereses: 'other',
}
const normalize = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const clean = (s: string) =>
  s.replace(/^[\s|·•,–—-]+|[\s|·•,–—-]+$/gu, '').trim()
const split = (line: string) =>
  line
    .split(/\s*[|·•]\s*|\s+[-–—]\s+/i)
    .map(clean)
    .filter(Boolean)
const period =
  /(?:\b(?:(?:ene|jan|feb|mar|abr|apr|may|jun|jul|ago|aug|sep|set|oct|nov|dic|dec)[a-z]{0,7}\.?\s+(?:de\s+)?|\d{1,2}[/.])?(?:19|20)\d{2})\s*(?:-|–|—|hasta|\ba\b|to)\s*(?:(?:(?:ene|jan|feb|mar|abr|apr|may|jun|jul|ago|aug|sep|set|oct|nov|dic|dec)[a-z]{0,7}\.?\s+(?:de\s+)?|\d{1,2}[/.])?(?:19|20)\d{2}|actualidad|presente|actual|hoy|present|current|en curso)\b/i
const bullet = /^[-•▪*●–]\s*/
function header(cv: Resume, lines: string[], pending: string[]) {
  const rest: string[] = []
  for (let line of lines) {
    for (const [key, pattern] of [
      ['email', /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i],
      ['link', /(?:https?:\/\/|www\.|linkedin\.com\/|github\.com\/)[^\s|·]+/i],
      ['phone', /(?:\+?\d[\d ().-]{6,}\d)/],
    ] as const) {
      const match = line.match(pattern)?.[0]
      if (match && !cv[key] && !period.test(match)) {
        cv[key] = match.trim()
        line = line.replace(match, '')
      }
    }
    line = clean(
      line.replace(
        /\b(?:tel[eé]fono|tel|celular|correo(?: electrónico)?|email|e-mail|phone|linkedin|ubicación|dirección|nombre(?: completo)?|cargo)\s*:\s*/gi,
        '',
      ),
    )
    if (!line || /^(cv|curr[ií]culum(?: vitae)?|resume)$/i.test(line)) continue
    rest.push(
      ...line
        .split(/\s*[|·•]\s*/)
        .map(clean)
        .filter(Boolean),
    )
  }
  for (const s of rest) {
    if (s.length > 110 || bullet.test(s)) {
      pending.push(s)
      continue
    }
    if (!cv.city && /,\s*\p{L}/u.test(s) && !s.includes('@') && s.length < 55) {
      cv.city = s
      continue
    }
    if (!cv.name && /^[\p{L} .’'-]{2,75}$/u.test(s) && !cv.role) cv.name = s
    else if (!cv.role) cv.role = s
    else if (!cv.city && s.length < 55) cv.city = s
    else pending.push(s)
  }
}
function entries(lines: string[], education: boolean) {
  const rows: { title: string; org: string; dates: string; body: string[] }[] =
    []
  let waiting: string[] = []
  const flush = () => {
    if (!waiting.length) return
    const [title = '', org = '', ...body] = waiting.flatMap(split)
    rows.push({ title, org, dates: '', body })
    waiting = []
  }
  for (const line of lines) {
    const prev = rows.at(-1)
    const date =
      line.match(period)?.[0] ??
      (education ? line.match(/\b(?:19|20)\d{2}\b/)?.[0] : undefined)
    if (bullet.test(line)) {
      if (prev && waiting.length && !waiting.some((l) => split(l).length > 1)) {
        prev.body.push(...waiting)
        waiting = []
      }
      flush()
      if (!rows.length) rows.push({ title: '', org: '', dates: '', body: [] })
      rows.at(-1)!.body.push(line.replace(bullet, ''))
    } else if (date) {
      const label = clean(line.replace(date, ''))
      const parts = split(label)
      if (
        !education &&
        parts.length === 1 &&
        !waiting.length &&
        /\s(?:en|at)\s/i.test(label)
      ) {
        const [role, ...company] = label.split(/\s(?:en|at)\s/i)
        parts.splice(0, 1, role, company.join(' en '))
      }
      const need =
        parts.length >= 2
          ? 0
          : parts.length === 1 || split(waiting.at(-1) ?? '').length >= 2
            ? 1
            : 2
      const leading = waiting.splice(Math.max(0, waiting.length - need))
      if (prev) prev.body.push(...waiting)
      else flush()
      waiting = []
      const [title = '', org = '', ...body] = [
        ...leading.flatMap(split),
        ...parts,
      ]
      rows.push({ title, org, dates: date, body })
    } else if (education && split(line).length >= 2 && waiting.length) {
      flush()
      waiting.push(line)
    } else if (prev && !prev.title) {
      prev.title = line
    } else if (
      prev &&
      !prev.org &&
      !waiting.length &&
      line.length < 65 &&
      !/[.!?]$/.test(line)
    ) {
      prev.org = line
    } else if (prev && (/[.!?]$/.test(line) || line.length > 100)) {
      prev.body.push(...waiting, line)
      waiting = []
    } else waiting.push(line)
  }
  if (education) flush()
  else if (rows.length) rows.at(-1)!.body.push(...waiting)
  else flush()
  return rows
}
export function importResume(text: string) {
  const cv = blank()
  const pending: string[] = []
  const blocks: Record<Block, string[]> = {
    header: [],
    summary: [],
    work: [],
    edu: [],
    skills: [],
    langs: [],
    extra: [],
    other: [],
  }
  let block: Block = 'header'
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim()
    if (!line) continue
    const [candidate, ...rest] = line.split(':')
    const key = normalize(candidate)
    if (Object.hasOwn(headings, key)) {
      block = headings[key]
      if (block === 'other') pending.push(candidate)
      line = rest.join(':').trim()
      if (!line) continue
    }
    blocks[block].push(line)
  }
  header(cv, blocks.header, pending)
  for (const key of ['summary', 'skills', 'langs', 'extra'] as const)
    cv[key] = blocks[key].join('\n')
  const jobs = entries(blocks.work, false)
  const studies = entries(blocks.edu, true)
  if (jobs.length + studies.length > 80)
    throw Error(
      'Hay demasiadas entradas. Revisa los saltos de línea o importa un texto más corto.',
    )
  cv.work = jobs.map((j) => ({
    role: j.title,
    company: j.org,
    dates: j.dates,
    body: j.body.join('\n'),
  }))
  cv.edu = studies.map((e) => ({
    degree: e.title,
    school: e.org,
    dates: e.dates,
  }))
  pending.push(...studies.flatMap((e) => e.body), ...blocks.other)
  cv.title = cv.name ? 'CV · ' + cv.name : 'CV importado'
  return { cv, pending: pending.join('\n') }
}
