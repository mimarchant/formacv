import { sectionIndex, type Resume } from './defaults'
import { normal, contains } from './keywords'

export function analyze(cv: Resume) {
  const terms = new Map<string, string>()
  for (const term of cv.terms.split(/[,;\n]/))
    if (normal(term)) terms.set(normal(term), term.trim())
  const jobs = [
    ...cv.work.map((j) => ({
      source: j.company || j.role || 'Experiencia',
      body: j.body,
    })),
    ...cv.projects.map((p) => ({ source: p.name || 'Proyecto', body: p.body })),
  ].flatMap(({ source, body }) =>
    body.split('\n').map((text) => ({ source, text })),
  )
  const mentions = [
    { source: 'Habilidades', text: cv.skills, section: sectionIndex('skills') },
    { source: 'Perfil', text: cv.summary, section: sectionIndex('summary') },
    { source: 'Cargo', text: cv.role, section: sectionIndex('name') },
    { source: 'Idiomas', text: cv.langs, section: sectionIndex('langs') },
    { source: 'Certificaciones', text: cv.extra, section: sectionIndex('extra') },
    ...cv.work.map((j) => ({
      source: 'Cargo anterior',
      text: j.role,
      section: sectionIndex('work'),
    })),
    ...cv.projects.map((p) => ({
      source: 'Proyecto',
      text: p.name + ', ' + p.tech,
      section: sectionIndex('projects'),
    })),
    ...cv.edu.map((e) => ({
      source: 'Educación',
      text: e.degree,
      section: sectionIndex('edu'),
    })),
  ]
  const evidence: { term: string; source: string; text: string }[] = []
  const mentioned: { term: string; source: string; section: number }[] = []
  const missing: string[] = []
  const indexed = jobs.map((j) => ({ ...j, key: normal(j.text) }))
  const fields = mentions.map((m) => ({ ...m, key: normal(m.text) }))
  for (const term of terms.values()) {
    const job = indexed.find((j) => contains(j.key, term))
    if (job) {
      evidence.push({ term, source: job.source, text: job.text })
      continue
    }
    const mention = fields.find((m) => contains(m.key, term))
    if (mention)
      mentioned.push({ term, source: mention.source, section: mention.section })
    else missing.push(term)
  }
  return {
    evidence,
    mentioned,
    missing,
    total: terms.size,
    found: terms.size - missing.length,
  }
}

// Mantiene el orden original en empates. Cada logro permanece en su empleo.
export function prioritize(cv: Resume) {
  const terms = [
    ...new Set(
      cv.terms
        .split(/[,;\n]/)
        .map(normal)
        .filter(Boolean),
    ),
  ]
  function sort(text: string, separator: string) {
    const values = text.split(separator)
    if (values.length < 2 || values.some((v) => !v.trim())) return text
    const scored = values
      .map((value, index) => {
        const key = normal(value)
        return {
          value,
          index,
          score: terms.filter((t) => contains(key, t)).length,
        }
      })
      .sort((a, b) => b.score - a.score)
    if (scored.every((v, i) => v.index === i)) return text
    return scored
      .map((v) => (separator === ',' ? v.value.trim() : v.value))
      .join(separator === ',' ? ', ' : '\n')
  }
  return {
    skills: /[;\n]/.test(cv.skills) ? cv.skills : sort(cv.skills, ','),
    bodies: cv.work.map((job) => sort(job.body, '\n')),
  }
}
