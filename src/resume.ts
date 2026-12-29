import type { Resume } from './defaults'
import { normal, contains } from './keywords'

export type Line = [kind: string, value: string]

export function buildLines(cv: Resume) {
  const lines: Line[] = []
  function add(type: string, value: string) {
    if (value.trim()) lines.push([type, value.trim()])
  }
  function section(title: string, value: string) {
    if (value.trim()) {
      add('heading', title)
      add('body', value)
    }
  }
  function bullets(body: string) {
    for (const line of body.split('\n')) {
      const text = line.replace(/^\s*[-•*]\s*/, '').trim()
      if (text) add('bullet', '• ' + text)
    }
  }
  const join = (...values: string[]) =>
    values
      .map((v) => v.trim())
      .filter(Boolean)
      .join('  |  ')
  add('name', cv.name)
  add('role', cv.role)
  add('contact', join(cv.city, cv.email, cv.phone))
  add('contact', cv.link)
  section('Perfil profesional', cv.summary)
  const jobs = cv.work.filter((job) => Object.values(job).some((v) => v.trim()))
  if (jobs.length) add('heading', 'Experiencia laboral')
  for (const job of jobs) {
    add('position', job.role)
    add('meta', join(job.company, job.dates))
    bullets(job.body)
  }
  const projects = cv.projects.filter((item) =>
    Object.values(item).some((v) => v.trim()),
  )
  if (projects.length) add('heading', 'Proyectos')
  for (const item of projects) {
    add('position', item.name)
    add('meta', join(item.tech, item.dates, item.link))
    bullets(item.body)
  }
  const studies = cv.edu.filter((item) =>
    Object.values(item).some((v) => v.trim()),
  )
  if (studies.length) add('heading', 'Educación')
  for (const item of studies) {
    add('position', item.degree)
    add('meta', join(item.school, item.dates))
  }
  section('Habilidades', cv.skills)
  section('Idiomas', cv.langs)
  section('Certificaciones y cursos', cv.extra)
  return lines
}

// Sigue el orden de `sections`.
export function checks(cv: Resume): boolean[] {
  return [
    !!(
      cv.name.trim() &&
      cv.role.trim() &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cv.email.trim()) &&
      cv.phone.replace(/\D/g, '').length >= 7
    ),
    !!cv.summary.trim(),
    cv.work.length > 0 &&
      cv.work.every(
        (j) =>
          !!(
            j.company.trim() &&
            j.role.trim() &&
            j.dates.trim() &&
            j.body.trim()
          ),
      ),
    cv.projects.length > 0 &&
      cv.projects.every((p) => !!(p.name.trim() && p.body.trim())),
    cv.edu.length > 0 &&
      cv.edu.every(
        (e) => !!(e.degree.trim() && e.school.trim() && e.dates.trim()),
      ),
    !!cv.skills.trim(),
    !!cv.langs.trim(),
    !!cv.extra.trim(),
  ]
}

export function compare(lines: Line[], raw: string) {
  const terms = new Map<string, string>()
  for (const word of raw.split(/[,;\n]/)) {
    if (normal(word)) terms.set(normal(word), word.trim())
  }
  const text = normal(
    lines
      .filter(([type]) => !['name', 'contact', 'heading'].includes(type))
      .map(([, v]) => v)
      .join(' '),
  )
  const found: string[] = [],
    missing: string[] = []
  for (const term of terms.values()) {
    if (contains(text, term)) found.push(term)
    else missing.push(term)
  }
  return { found, missing, total: terms.size }
}
