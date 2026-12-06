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
