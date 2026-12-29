import { blank, type Project, type Resume } from './defaults'

type Block =
  | 'header'
  | 'summary'
  | 'work'
  | 'projects'
  | 'edu'
  | 'skills'
  | 'langs'
  | 'extra'
  | 'other'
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
  proyectos: 'projects',
  'proyectos personales': 'projects',
  'proyectos destacados': 'projects',
  projects: 'projects',
  'personal projects': 'projects',
  referencias: 'other',
  intereses: 'other',
}
const normalize = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
// Un título combinado, como «Educación y certificaciones», usa la sección de
// su primera parte.
function findBlock(key: string): Block | undefined {
  if (Object.hasOwn(headings, key)) return headings[key]
  const parts = key.split(/\s+(?:y|e|and)\s+|\s*[&/]\s*/)
  if (parts.length === 2 && parts.every((p) => Object.hasOwn(headings, p)))
    return headings[parts[0]]
}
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
const linkLabel =
  /^(?:repositorio|repo|github|demo|enlace|link|sitio(?: web)?|web|url|código)?\s*:?$/i
// Una fecha de estudios puede ser un año, un mes con año o «En curso».
const studyDate =
  /\ben curso(?:\s*\((?:19|20)\d{2}\))?|(?:\b(?:ene|jan|feb|mar|abr|apr|may|jun|jul|ago|aug|sep|set|oct|nov|dic|dec)[a-z]{0,7}\.?\s+(?:de\s+)?)?\b(?:19|20)\d{2}\b/i
const link = /(?:https?:\/\/|www\.|linkedin\.com\/|github\.com\/)[^\s|·•,]+/gi
const connector =
  /(?:[,(/|]|\s(?:de|del|al?|el|la|los|las|un|una|y|e|o|u|en|con|sin|por|para|que|su|sus|the|an|of|and|or|to|in|on|with|for))$/i
const label = /^[^,:]{2,40}:/
// Un PDF corta los párrafos al llegar al margen. Une esas líneas para que la
// continuación de un logro no se importe como otro logro. El ancho se estima
// con la línea más larga. Sobre 160 caracteres se asume texto sin cortes.
function unwrap(lines: string[], width: number, kind: Block) {
  if (width > 160) return lines
  const result: string[] = []
  let last = ''
  for (const line of lines) {
    const long = last.length >= Math.max(40, width * 0.7)
    const open = !/[.!?;:]$/.test(last)
    const flows = open && (/^\p{Ll}/u.test(line) || connector.test(last))
    let join = long && !bullet.test(line)
    if (kind === 'summary') join &&= flows || last.length >= width * 0.8
    else if (kind === 'work' || kind === 'projects')
      join &&=
        flows ||
        (open &&
          (bullet.test(last) || !period.test(last)) &&
          !period.test(line) &&
          /[.!?;]$/.test(line))
    else join &&= flows && !label.test(line)
    if (join) result[result.length - 1] += ' ' + line
    else result.push(line)
    last = line
  }
  return result
}
function header(cv: Resume, lines: string[], pending: string[]) {
  const rest: { s: string; row: number; contact: boolean }[] = []
  const links: string[] = []
  for (const [row, raw] of lines.entries()) {
    let contact = false
    let line = raw.replace(link, (match) => {
      links.push(match)
      return ''
    })
    for (const [key, pattern] of [
      ['email', /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i],
      ['phone', /(?:\+?\d[\d ().-]{6,}\d)/],
    ] as const) {
      const match = line.match(pattern)?.[0]
      if (match && !cv[key] && !period.test(match)) {
        cv[key] = match.trim()
        contact = true
        line = line.replace(match, '')
      }
    }
    line = clean(
      line.replace(
        /\b(?:tel[eé]fono|tel|celular|correo(?: electrónico)?|email|e-mail|phone|linkedin|github|portafolio|ubicación|dirección|nombre(?: completo)?|cargo)\s*:\s*/gi,
        '',
      ),
    )
    if (!line || /^(cv|curr[ií]culum(?: vitae)?|resume)$/i.test(line)) continue
    rest.push(
      ...line
        .split(/\s*[|·•]\s*/)
        .map(clean)
        .filter(Boolean)
        .map((s) => ({ s, row, contact })),
    )
  }
  // La ciudad suele estar junto al correo o al teléfono. Una lista de
  // tecnologías también tiene comas, por eso se busca primero ahí.
  const place = (s: string) =>
    /^[^,]+(?:,\s*\p{L}[^,]*){1,2}$/u.test(s) &&
    !s.includes('@') &&
    s.length < 55
  const city = rest.findIndex((item) => item.contact && place(item.s))
  if (city >= 0) cv.city = rest.splice(city, 1)[0].s
  let roleRow = -1
  cv.link = links.join(' | ')
  for (const { s, row } of rest) {
    if (s.length > 110 || bullet.test(s)) {
      pending.push(s)
      continue
    }
    if (row === roleRow && s.includes(',') && !place(s)) {
      cv.role += ' | ' + s
      continue
    }
    if (!cv.city && place(s)) {
      cv.city = s
      continue
    }
    if (!cv.name && /^[\p{L} .’'-]{2,75}$/u.test(s) && !cv.role) cv.name = s
    else if (!cv.role) {
      cv.role = s
      roleRow = row
    } else if (!cv.city && s.length < 55) cv.city = s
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
  for (const raw of lines) {
    const prev = rows.at(-1)
    let line = raw
    if (education && bullet.test(raw)) {
      const item = raw.replace(bullet, '')
      const parts = split(item)
      // Una lista de cursos, con o sin fecha.
      if (parts.length >= 2 && !period.test(item) && !studyDate.test(item)) {
        flush()
        const [title, org, ...body] = parts
        rows.push({ title, org, dates: '', body })
        continue
      }
      if (parts.length >= 2 || studyDate.test(item)) {
        flush()
        line = item
      }
    }
    const date =
      line.match(period)?.[0] ??
      (education ? line.match(studyDate)?.[0] : undefined)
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
// Admite «Nombre — Tecnologías: descripción» y nombre, detalle y viñetas en
// líneas separadas, como los exporta FormaCV.
function projectEntries(lines: string[]) {
  const rows: (Omit<Project, 'body'> & { body: string[] })[] = []
  const add = (name = '') => {
    rows.push({ name, tech: '', dates: '', link: '', body: [] })
    return rows.at(-1)!
  }
  const sentence = (s: string) => /[.!?]$/.test(s) || s.length > 100
  lines.forEach((raw, i) => {
    let item = rows.at(-1)
    if (bullet.test(raw)) {
      item ??= add()
      const text = raw.replace(bullet, '')
      const found = text.match(link)
      // «Repositorio: https://…» es el enlace del proyecto.
      if (found && linkLabel.test(text.replace(link, '').trim()))
        item.link = [item.link, ...found].filter(Boolean).join(' | ')
      else item.body.push(text)
      return
    }
    const urls: string[] = []
    let line = raw.replace(link, (match) => {
      urls.push(match)
      return ''
    })
    let [, head = '', text = ''] = line.match(/^([^:]{2,120}):\s+(.+)$/) ?? []
    // Las fechas dentro de una descripción forman parte de la frase.
    const title = head || (sentence(line) && split(line).length < 2 ? '' : line)
    const dates =
      title.match(period)?.[0] ?? title.match(/\b(?:19|20)\d{2}\)?$/)?.[0] ?? ''
    if (head) head = clean(head.replace(dates, ''))
    line = clean(line.replace(dates, ''))
    if (head && item && /^(?:tecnolog|herramient|stack|tech)/i.test(head))
      item.tech ||= text
    else if (head) {
      const [name, ...tech] = split(head)
      item = add(name)
      item.tech = tech.join(', ')
      item.body.push(text)
    } else if (line) {
      const parts = split(line)
      const detail =
        item &&
        !item.tech &&
        !item.body.length &&
        (urls.length || dates || /,/.test(line) || bullet.test(lines[i + 1]))
      if (item && sentence(line) && parts.length < 2) item.body.push(line)
      else if (item && detail) item.tech = parts.join(', ')
      else {
        const rest = parts.slice(1).join(' — ')
        item = add(parts[0])
        if (sentence(rest)) item.body.push(rest)
        else item.tech = rest
      }
    }
    item ??= add()
    item.dates ||= dates
    item.link ||= urls.join(' | ')
  })
  return rows.map((row) => ({ ...row, body: row.body.join('\n') }))
}
export function importResume(text: string) {
  const cv = blank()
  const pending: string[] = []
  const blocks: Record<Block, string[]> = {
    header: [],
    summary: [],
    work: [],
    projects: [],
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
    const found = findBlock(key)
    // «Herramientas: Git» dentro de Habilidades o de un proyecto es un detalle,
    // no un título.
    const category =
      (block === 'skills' || block === 'projects') &&
      found === 'skills' &&
      rest.join('').trim()
    if (found && !category) {
      block = found
      if (block === 'other') pending.push(candidate)
      line = rest.join(':').trim()
      if (!line) continue
    }
    blocks[block].push(line)
  }
  header(cv, blocks.header, pending)
  const width = Math.max(
    0,
    ...text.split(/\r?\n/).map((line) => line.trim().length),
  )
  for (const key of [
    'summary',
    'skills',
    'langs',
    'extra',
    'work',
    'projects',
    'edu',
    'other',
  ] as const)
    blocks[key] = unwrap(blocks[key], width, key)
  for (const key of ['summary', 'skills', 'langs', 'extra'] as const)
    cv[key] = blocks[key].map((line) => line.replace(bullet, '')).join('\n')
  const jobs = entries(blocks.work, false)
  const studies = entries(blocks.edu, true)
  cv.projects = projectEntries(blocks.projects)
  if (jobs.length + studies.length + cv.projects.length > 80)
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
