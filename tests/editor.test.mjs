import test from 'node:test'
import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const load = async (name) =>
  (await runnerImport('./src/' + name + '.ts', { configFile: false })).module
const { blank, demo } = await load('defaults')
const { buildLines, compare, checks } = await load('resume')
const { makeWord } = await load('docx')

test('un CV vacío no exporta títulos sin contenido', () => {
  const cv = blank()
  cv.work.push({ role: ' ', company: '', dates: '', body: '' })
  assert.deepEqual(buildLines(cv), [])
  assert.ok(checks(cv).every((item) => !item))
})
test('los datos de contacto preceden al perfil y los logros son viñetas individuales', () => {
  const lines = buildLines(demo())
  assert.deepEqual(
    lines.slice(0, 5).map(([kind]) => kind),
    ['name', 'role', 'contact', 'contact', 'heading'],
  )
  assert.equal(lines.filter(([kind]) => kind === 'bullet').length, 5)
})
test('compara términos completos sin duplicados y omite datos de contacto', () => {
  const lines = [
    ['name', 'SQL'],
    ['body', 'Vue.js, TypeScript, C++ y gestión de proyectos'],
  ]
  assert.deepEqual(
    compare(lines, 'Vue, Vue.js, gestión de proyectos, C++, SQL, Java, C'),
    {
      found: ['Vue.js', 'gestión de proyectos', 'C++'],
      missing: ['SQL', 'Java', 'C'],
      total: 6,
    },
  )
})
test('Word conserva el texto y los ajustes de la plantilla sin tablas ni imágenes', async () => {
  const cv = demo()
  cv.name = 'José & Ana <CV>'
  Object.assign(cv.design, {
    template: 'clasico',
    accent: 'Petróleo',
    compact: true,
    font: 'Georgia',
  })
  const blob = makeWord(buildLines(cv), cv.design)
  const bytes = new Uint8Array(await blob.arrayBuffer())
  assert.deepEqual([...bytes.slice(0, 4)], [80, 75, 3, 4])
  // El generador interno empaqueta XML sin compresión.
  const content = new TextDecoder().decode(bytes)
  for (const part of [
    'José &amp; Ana &lt;CV&gt;',
    'w:val="106761"',
    'w:val="center"',
    'w:ascii="Georgia"',
    'w:line="250"',
  ])
    assert.ok(content.includes(part), part)
  assert.doesNotMatch(content, /<w:tbl|<w:drawing/)
})

const { restore, tailor, parseResume } = await load('portfolio')
const { analyze, prioritize } = await load('match')
const { suggest } = await load('keywords')
const offer =
  'Buscamos experiencia con React, TypeScript, Jest, Git, SQL y accesibilidad web.'

test('migra un borrador y mantiene cada copia y estado independientes', () => {
  const original = demo()
  const book = restore(null, JSON.stringify(original))
  const copy = tailor(book.items[0].cv, ' Postulación ', offer)
  copy.cv.work[0].body = 'Otro logro'
  copy.cv.edu[0].degree = 'Otro título'
  copy.cv.design.compact = !original.design.compact
  copy.stage = 'Entrevista'
  book.items.push(copy)
  book.active = copy.id
  const restored = restore(JSON.stringify(book), null)
  assert.deepEqual(restored, book)
  assert.deepEqual(restored.items[0].cv, original)
  assert.equal(copy.cv.title, 'Postulación')
})
test('separa logros, otras menciones y ausencias sin usar empresa, oferta ni contacto', () => {
  const cv = tailor(demo(), 'SQL', offer).cv
  cv.email = 'SQL'
  cv.work[0].company = 'SQL'
  const r = analyze(cv)
  assert.equal(r.total, 6)
  assert.equal(r.found, 5)
  assert.deepEqual(
    r.evidence.map((x) => x.term),
    ['React', 'TypeScript', 'Jest'],
  )
  assert.deepEqual(
    r.mentioned.map((x) => x.term),
    ['accesibilidad web', 'Git'],
  )
  assert.deepEqual(r.missing, ['SQL'])
})
test('ordena por relevancia sin inventar texto ni mover logros entre empleos', () => {
  const cv = tailor(demo(), 'A', offer).cv
  const original = structuredClone(cv)
  const sorted = prioritize(cv)
  const [a, b, c] = cv.work[0].body.split('\n')
  assert.equal(sorted.bodies[0], [b, c, a].join('\n'))
  assert.equal(sorted.bodies[1], cv.work[1].body)
  assert.match(sorted.skills, /^React, TypeScript, Git, Jest,/)
  assert.deepEqual(cv, original)
})
test('sugiere frases y conserva tecnologías con signos', () => {
  const cv = blank()
  cv.terms = suggest('Buscamos Vue.js y C++ para gestión de proyectos.')
  cv.skills = 'Vue, gestion de proyectos, C'
  const r = analyze(cv)
  assert.equal(r.total, 3)
  assert.deepEqual(r.missing, ['C++'])
})
test('rechaza respaldos incompletos y descarta opciones de diseño desconocidas', () => {
  assert.throws(() => parseResume({}))
  assert.throws(() => parseResume({ ...demo(), work: [null] }))
  assert.deepEqual(
    parseResume({ ...blank(), design: { template: '__proto__' } }).design,
    blank().design,
  )
})
