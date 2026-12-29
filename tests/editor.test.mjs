import test from 'node:test'
import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const load = async (name) =>
  (await runnerImport('./src/' + name + '.ts', { configFile: false })).module
const { blank, demo, sections, sectionIndex } = await load('defaults')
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
    spacing: 'compacto',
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

test('Word usa títulos y viñetas reales, y define cada estilo que aplica', async () => {
  const { unzipSync, strFromU8 } = await import('fflate')
  const blob = makeWord(buildLines(demo()), demo().design)
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()))
  const read = (name) => strFromU8(files[name])
  const xml = read('word/document.xml')
  const count = (id) => xml.split(`<w:pStyle w:val="${id}"/>`).length - 1
  assert.equal(count('Title'), 1)
  assert.equal(count('Heading1'), 5)
  assert.equal(count('Heading2'), 3)
  assert.equal(count('ListBullet'), 5)
  assert.equal(xml.split('<w:numId w:val="1"/>').length - 1, 5)
  assert.ok(!xml.includes('•'))
  assert.match(xml, />Experiencia laboral</)
  const styles = read('word/styles.xml')
  for (const [, id] of xml.matchAll(/<w:pStyle w:val="(\w+)"/g))
    assert.ok(styles.includes(`w:styleId="${id}"`), id)
  assert.match(read('word/numbering.xml'), /<w:num w:numId="1">/)
  for (const part of ['document', 'styles', 'numbering'])
    assert.ok(read('[Content_Types].xml').includes(`/word/${part}.xml`), part)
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
  copy.cv.design.spacing = 'compacto'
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

const { assess, prepare, verify, issue } = await load('compatibility')
const { onRequest } = (
  await runnerImport('./functions/api/compatibilidad.ts', { configFile: false })
).module
const input = prepare({
  ...demo(),
  job: 'Se requiere experiencia con React. SQL es excluyente.',
})
const exampleRows = [
  {
    requirement: 'React',
    priority: 'obligatorio',
    status: 'cumple',
    evidence: 'React y TypeScript',
    advice: 'Tu biblioteca muestra experiencia.',
  },
  {
    requirement: 'SQL',
    priority: 'excluyente',
    status: 'ausente',
    evidence: '',
    advice: '¿Has trabajado con consultas SQL?',
  },
]
test('el envío excluye identidad, contacto, empleadores y centros de estudio', () => {
  const cv = demo()
  cv.summary = 'Contacto correo@example.net +56 9 1234 5678 https://example.net'
  cv.job = 'Se requiere Vue. mail@example.org'
  const result = prepare(cv)
  assert.doesNotMatch(
    JSON.stringify(result),
    /example|Soto|Nube Digital|Universidad|1234|Santiago/,
  )
  assert.match(result.cv, /React/)
  assert.ok(issue({ cv: '', offer: '' }))
  assert.ok(issue({ ...result, cv: 'a'.repeat(10001) }))
})
test('un excluyente sin evidencia se destaca y los parciales valen la mitad', () => {
  const items = verify({ items: exampleRows }, input)
  assert.equal(assess(items).score, 40)
  assert.equal(assess(items).pending, 1)
  assert.equal(assess([{ ...items[0], status: 'parcial' }]).score, 50)
  assert.equal(assess([]).score, 0)
  assert.equal(
    verify({ items: exampleRows.concat(exampleRows) }, input).length,
    2,
  )
})
test('descarta informes con citas inexistentes, requisitos inventados o categorías inválidas', () => {
  for (const change of [
    { evidence: '10 años en React' },
    { requirement: 'Angular' },
    { priority: 'constructor' },
    { status: 'excelente' },
  ]) {
    assert.throws(() =>
      verify({ items: [{ ...exampleRows[0], ...change }] }, input),
    )
  }
})
const { newSession, session, reserve, network, challenge } =
  await load('server/guard')
const { cacheKey, readCache, writeCache, pruneCache } =
  await load('reportCache')
const secret = 'test-only'
const validCookie = (await newSession(secret)).split(';')[0]
function fakeDb() {
  const rows = new Map()
  return {
    rows,
    prepare(sql) {
      let args = []
      return {
        bind(...params) {
          args = params
          return this
        },
        async run() {
          if (sql.startsWith('DELETE FROM ai_usage WHERE id'))
            rows.delete(args[0])
          if (sql.startsWith('DELETE FROM ai_usage WHERE day'))
            for (const [id, r] of rows) if (r.day < args[0]) rows.delete(id)
        },
        async first() {
          const all = [...rows.values()]
          if (sql.startsWith('SELECT count'))
            return {
              used: all.filter(
                (r) => r.day === args[0] && r.visitor === args[1],
              ).length,
            }
          if (!sql.startsWith('INSERT')) throw Error('SQL inesperado')
          const [id, day, visitor, net, n, m] = args
          if (
            all.filter((r) => r.day === day && r.visitor === visitor).length >=
              n ||
            all.filter((r) => r.day === day && r.net === net).length >= m
          )
            return null
          rows.set(id, { day, visitor, net })
          return { id }
        },
      }
    },
  }
}
const { importResume } = await load('importResume')
const { rewriteIssue, verifyRewrite } = await load('rewrite')
const { repairAccents } = await load('resumeText')
const originalFetch = globalThis.fetch
test.after(() => {
  globalThis.fetch = originalFetch
})
globalThis.fetch = async (url, opts) => {
  assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
  const token = opts.body.get('response')
  return Response.json({
    success: token !== 'fail',
    hostname: token === 'other' ? 'evil.test' : 'cv.test',
    action: token === 'wrong' ? 'other' : 'analizar_cv',
  })
}
function endpoint(
  data,
  ai,
  origin = 'https://cv.test',
  db = fakeDb(),
  cookie = validCookie,
) {
  const body = JSON.stringify({ token: 'valid', ...data })
  return onRequest({
    request: new Request('https://cv.test/api/compatibilidad', {
      method: 'POST',
      headers: {
        origin,
        cookie,
        'CF-Connecting-IP': '192.0.2.10',
        'content-type': 'application/json',
        'content-length': String(new TextEncoder().encode(body).length),
      },
      body,
    }),
    env: { AI: ai, QUOTAS: db, TURNSTILE_SECRET: secret },
  })
}
test('la función solo transmite el texto consentido y responde sin caché', async () => {
  const response = await endpoint(
    { ...input, email: 'privado' },
    {
      run: async (_, params) => {
        const message = JSON.parse(params.messages[1].content)
        assert.equal(message.oferta, input.offer)
        assert.equal(message.cv.map((x) => x.texto).join('\n'), input.cv)
        const line = message.cv.find((x) =>
          x.texto.includes('28 componentes'),
        ).line
        return {
          response: JSON.stringify({
            items: [
              { ...exampleRows[0], line, evidence: 'contenido inventado' },
              exampleRows[1],
            ],
          }),
        }
      },
    },
  )
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const { items } = await response.json()
  assert.equal(items.length, 2)
  assert.match(items[1].evidence, /28 componentes/)
})
test('la función bloquea otros orígenes y responde ante errores sin simular resultados', async () => {
  assert.equal(
    (await endpoint(input, undefined, 'https://otra.test')).status,
    403,
  )
  assert.equal((await endpoint({})).status, 400)
  assert.equal((await endpoint(input)).status, 503)
  assert.equal(
    (await endpoint(input, { run: async () => ({ response: 'invalido' }) }))
      .status,
    502,
  )
})

test('rechaza referencias a líneas que no existen', async () => {
  const result = await endpoint(input, {
    run: async () => ({
      response: { items: [{ ...exampleRows[0], line: 777 }] },
    }),
  })
  assert.equal(result.status, 502)
})

test('rechaza token inválido, acción diferente, host incorrecto o cookie modificada antes de la IA', async () => {
  let calls = 0
  const ai = {
    run: async () => {
      calls++
    },
  }
  for (const token of ['', 'fail', 'wrong', 'other', 'x'.repeat(2049)])
    assert.equal((await endpoint({ ...input, token }, ai)).status, 403)
  assert.equal(
    (await endpoint(input, ai, undefined, fakeDb(), validCookie + 'x')).status,
    403,
  )
  assert.equal(calls, 0)
})
test('el cuarto análisis no llama al modelo, incluso en paralelo', async () => {
  let calls = 0
  const db = fakeDb()
  const ai = {
    run: async () => {
      calls++
      return { response: { items: [exampleRows[1]] } }
    },
  }
  const all = await Promise.all(
    Array.from({ length: 4 }, () => endpoint(input, ai, undefined, db)),
  )
  assert.deepEqual(all.map((x) => x.status).sort(), [200, 200, 200, 429])
  assert.equal(calls, 3)
  assert.ok(
    Number(all.find((x) => x.status === 429).headers.get('Retry-After')) > 0,
  )
  assert.doesNotMatch(
    JSON.stringify([...db.rows.values()]),
    /192.0.2|React|SQL/,
  )
})
test('renueva el día UTC, limita la red y libera los análisis fallidos', async () => {
  const db = fakeDb()
  for (const response of ['error', { items: [] }])
    await endpoint(input, { run: async () => ({ response }) }, undefined, db)
  assert.equal(db.rows.size, 0)
  for (let i = 0; i < 10; i++)
    assert.equal(
      (await reserve(db, secret, String(i), '192.0.2.10', 86399999)).ok,
      i < 9,
    )
  assert.equal(
    (await reserve(db, secret, '0', '192.0.2.10', 86400000)).ok,
    true,
  )
  assert.equal(db.rows.size, 1)
  assert.equal(network('2001:db8::1'), network('2001:db8:0:0:1::42'))
})
const { verifyAudit, auditScore, numberedLines } = await load('audit')
const auditInput = {
  cv: 'Reduje los errores un 20% para 80 clientes.\n' + input.cv,
  offer: '',
  mode: 'audit',
}
const auditRows = Array.from({ length: 5 }, (_, i) => ({
  area: i + 1,
  lines: i === 2 ? [1, 1, 0, 1] : [1, 0, 1, 1],
  advice: 'Destaca el impacto del proyecto.',
}))
test('el informe local requiere ambos textos, valida su integridad y caduca en 24 h', async (t) => {
  const rows = new Map()
  const store = {
    get length() {
      return rows.size
    },
    key: (i) => [...rows.keys()][i],
    getItem: (k) => rows.get(k),
    setItem: (k, v) => rows.set(k, v),
    removeItem: (k) => rows.delete(k),
  }
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    value: store,
    configurable: true,
  })
  t.after(() => {
    if (prev) Object.defineProperty(globalThis, 'localStorage', prev)
    else delete globalThis.localStorage
  })
  const rewrite = {
    cv: 'Creé 4 informes mensuales.',
    mode: 'summary',
    offer: '',
  }
  const rewriteKey = await cacheKey(rewrite)
  const options = ['Elaboré 4 informes cada mes.']
  assert.equal(await writeCache(rewriteKey, options), true)
  assert.deepEqual(await readCache(rewriteKey, rewrite), options)
  assert.doesNotMatch(rows.get(rewriteKey.name), /informes/)
  assert.notEqual(
    rewriteKey.name,
    (await cacheKey({ ...rewrite, mode: 'experience' })).name,
  )
  const auditKey = await cacheKey(auditInput)
  assert.notEqual(
    auditKey.name,
    (await cacheKey({ ...auditInput, mode: undefined })).name,
  )
  assert.equal(await writeCache(auditKey, auditRows), true)
  assert.deepEqual(await readCache(auditKey, auditInput), auditRows)
  assert.equal(await readCache(auditKey, input), undefined)
  pruneCache(true)
  const key = await cacheKey(input)
  const items = verify({ items: exampleRows }, input)
  assert.equal(await writeCache(key, items), true)
  assert.deepEqual(await readCache(await cacheKey(input), input), items)
  assert.doesNotMatch(rows.get(key.name), /React|evidence/)
  for (const field of ['cv', 'offer']) {
    const changed = { ...input, [field]: input[field] + '!' }
    assert.equal(await readCache(await cacheKey(changed), changed), undefined)
  }
  const data = JSON.parse(rows.get(key.name))
  rows.set(key.name, JSON.stringify({ ...data, expires: data.expires + 1 }))
  assert.equal(await readCache(key, input), undefined)
  rows.set(key.name, JSON.stringify(data))
  const now = t.mock.method(Date, 'now', () => data.expires)
  assert.equal(await readCache(key, input), undefined)
  assert.equal(rows.size, 0)
  now.mock.restore()
})

const { fileType, wordXml, pageText, maxBytes } = await load('readResume')
const { zipSync, strToU8 } = await import('fflate')
test('acepta únicamente PDF o DOCX válidos en tamaño, sin depender de mayúsculas', () => {
  assert.equal(fileType({ name: 'perfil.PDF', size: maxBytes }), 'pdf')
  assert.equal(fileType({ name: 'perfil.docx', size: 100 }), 'docx')
  for (const file of [
    { name: 'perfil.doc', size: 3 },
    { name: 'perfil.pdf', size: 0 },
    { name: 'perfil.pdf', size: maxBytes + 1 },
    { name: 'perfil.pdf.exe', size: 10 },
  ])
    assert.throws(() => fileType(file))
})
test('extrae solo el cuerpo Word de un DOCX generado por FormaCV', async () => {
  const doc = makeWord(buildLines(demo()), demo().design)
  const xml = await wordXml(new Uint8Array(await doc.arrayBuffer()))
  assert.match(xml, /Valentina Soto/)
  assert.match(xml, /pruebas con Jest/)
  const zip = zipSync({
    'word/document.xml': strToU8('<doc>áéñ</doc>'),
    'word/media/photo.png': strToU8('imagen'),
  })
  assert.equal(await wordXml(zip), '<doc>áéñ</doc>')
})
test('rechaza un ZIP sin documento, entidades externas y XML demasiado grande', async () => {
  for (const data of [
    { 'other.xml': strToU8('texto') },
    { 'word/document.xml': strToU8('<!DOCTYPE test><doc/>') },
    { 'word/document.xml': new Uint8Array(4194305) },
  ])
    await assert.rejects(wordXml(zipSync(data)))
})
test('recompone líneas de PDF respetando separaciones entre palabras', () => {
  const piece = (str, x, y, width, hasEOL = false) => ({
    str,
    transform: [1, 0, 0, 1, x, y],
    width,
    height: 10,
    hasEOL,
  })
  assert.equal(
    pageText([
      piece('Type', 0, 50, 20),
      piece('Script', 20, 50, 30),
      piece('y Vue', 55, 50, 25, true),
      piece('React', 0, 30, 20),
      piece('Git', 0, 10, 10),
    ]),
    'TypeScript y Vue\nReact\nGit',
  )
})
test('el texto del archivo permite ocultar correo, teléfono y enlaces antes de enviar', async () => {
  const { redact } = await load('compatibility')
  assert.equal(
    redact('CV prueba@example.net +56 9 1234 5678 https://example.net'),
    'CV [correo] [número] [enlace]',
  )
})

test('la evaluación exige cinco áreas, veinte criterios y referencias válidas', () => {
  assert.equal(issue(auditInput), '')
  assert.ok(issue({ ...auditInput, offer: input.offer }))
  assert.ok(issue({ ...input, mode: 'other' }))
  assert.ok(issue({ ...auditInput, cv: 'corto' }))
  assert.equal(auditScore(verifyAudit({ items: auditRows }, auditInput.cv)), 75)
  assert.equal(
    auditScore(auditRows.map((r) => ({ ...r, lines: [0, 0, 0, 0] }))),
    0,
  )
  assert.equal(numberedLines('a'.repeat(801)).length, 3)
  for (const change of [
    { area: 2 },
    { lines: [1, 1, 1] },
    { lines: [0, 0, 0, 500] },
    { lines: [0, 0, 0, -1] },
    { advice: '' },
  ])
    assert.throws(() =>
      verifyAudit(
        { items: [{ ...auditRows[0], ...change }, ...auditRows.slice(1)] },
        input.cv,
      ),
    )
  assert.throws(() => verifyAudit({ items: auditRows.slice(1) }, input.cv))
})
test('la evaluación omite la oferta y comparte cupo y verificación con comparación', async () => {
  const db = fakeDb()
  let message
  const ai = {
    run: async (_, request) => {
      message = JSON.parse(request.messages[1].content)
      return { response: JSON.stringify({ items: auditRows }) }
    },
  }
  const audit = (data, model = ai) => endpoint(data, model, undefined, db)
  assert.equal((await audit({ ...auditInput, token: 'fail' })).status, 403)
  assert.equal(
    (
      await audit(auditInput, {
        run: async () => ({ response: { items: [] } }),
      })
    ).status,
    502,
  )
  assert.equal(db.rows.size, 0)
  const result = await audit(auditInput)
  assert.equal(result.status, 200)
  assert.deepEqual((await result.json()).items, auditRows)
  assert.equal('oferta' in message, false)
  assert.equal(message.cv[0].line, 1)
  for (let i = 0; i < 2; i++)
    assert.equal(
      (
        await audit(input, {
          run: async () => ({ response: { items: [exampleRows[1]] } }),
        })
      ).status,
      200,
    )
  assert.equal((await audit(auditInput)).status, 429)
})

test('reconoce un resultado porcentual explícito aunque la IA lo omita y descarta fechas', () => {
  const rows = auditRows.map((r) => ({ ...r, lines: [1, 0, 1, 0] }))
  const impact = (cv) => verifyAudit({ items: rows }, cv)[2].lines
  assert.deepEqual(
    impact(
      'Desarrollador 2020 - 2024\nReduje el tiempo de carga del catálogo en un 35% mediante carga diferida.',
    ),
    [1, 2, 0, 2],
  )
  assert.deepEqual(
    impact('Desarrollador 2020 - 2024\nObjetivo: aumentar las ventas un 20%'),
    [1, 0, 0, 0],
  )
  assert.deepEqual(impact('Construí sitios para 12 clientes.'), [1, 0, 1, 0])
})

test('importa el texto exportado por FormaCV en una copia independiente', () => {
  const original = demo()
  const plain = buildLines(original)
    .map(([, value]) => value)
    .join('\n')
  const { cv, pending } = importResume(plain)
  for (const key of [
    'name',
    'email',
    'role',
    'phone',
    'city',
    'link',
    'skills',
    'summary',
    'langs',
    'work',
    'edu',
  ])
    assert.deepEqual(cv[key], original[key], key)
  assert.equal(pending, '')
  assert.equal(cv.job, '')
  assert.ok(!cv.demo)
})
test('importa títulos en inglés, periodos y datos sin clasificar', () => {
  const { cv, pending } = importResume(
    'Ana Lagos\nWeb developer\nana@example.com\nSummary: Frontend developer\nWork experience\nDeveloper | Example | Jan 2021 - Present\n• Delivered 4 applications.\nEducation\nIngeniería en Computación\nUniversidad Central | 2020\nSkills: Vue, Git\nProjects\nMi proyecto\nIntereses\nFotografía',
  )
  assert.equal(cv.name, 'Ana Lagos')
  assert.equal(cv.work[0].company, 'Example')
  assert.equal(cv.work[0].dates, 'Jan 2021 - Present')
  assert.equal(cv.work[0].body, 'Delivered 4 applications.')
  assert.equal(cv.edu[0].degree, 'Ingeniería en Computación')
  assert.equal(cv.edu[0].school, 'Universidad Central')
  assert.equal(cv.skills, 'Vue, Git')
  assert.equal(cv.projects[0].name, 'Mi proyecto')
  assert.match(pending, /Fotografía/)
})
test('une las líneas cortadas por el PDF sin mezclar logros, cargos ni categorías', () => {
  const { cv, pending } = importResume(`Ana Lagos
Desarrolladora Frontend
Santiago, Chile | ana@example.com
linkedin.com/in/ana-demo | github.com/ana-demo
Perfil Profesional
Desarrolladora con experiencia en aplicaciones web para comercio, salud y educación con Vue.
Me interesan el rendimiento, la accesibilidad y las pruebas automatizadas en equipos que usan
TypeScript.
Habilidades Técnicas
Lenguajes: TypeScript, JavaScript, Python
Calidad y entrega: pruebas unitarias, integración continua, análisis estático, SEO técnico,
WCAG 2.2
Herramientas: Git, Figma
Idiomas: Español nativo
Experiencia Laboral
Desarrolladora Senior — Norte Abr 2026 – Actualidad
Desarrolladora — Norte May 2025 – Feb 2026
• Desarrollé formularios de varios pasos con validación, junto a módulos y componentes
reutilizables.
• Documenté los estándares del equipo y creé una guía completa de uso del sistema de diseño
Prisma con ejemplos accesibles.
• Coordiné la migración completa de los sitios públicos y privados hacia la plataforma nueva
Desarrolladora Web
Sur
2020 – 2022
• Automaticé pagos`)
  assert.equal(cv.link, 'linkedin.com/in/ana-demo | github.com/ana-demo')
  assert.equal(pending, '')
  assert.ok(!cv.summary.includes('\n'))
  assert.deepEqual(cv.skills.split('\n'), [
    'Lenguajes: TypeScript, JavaScript, Python',
    'Calidad y entrega: pruebas unitarias, integración continua, análisis estático, SEO técnico, WCAG 2.2',
    'Herramientas: Git, Figma',
  ])
  assert.equal(cv.langs, 'Español nativo')
  assert.deepEqual(
    cv.work.map((j) => [
      j.role,
      j.company,
      j.body && j.body.split('\n').length,
    ]),
    [
      ['Desarrolladora Senior', 'Norte', ''],
      ['Desarrolladora', 'Norte', 3],
      ['Desarrolladora Web', 'Sur', 1],
    ],
  )
})
const project = {
  name: 'Ruta Verde',
  tech: 'Vue 3, NestJS, PostgreSQL',
  dates: '2024 – 2025',
  link: 'https://ruta.example',
  body: 'Creé un planificador de viajes en bicicleta.\nIntegré mapas con Leaflet.',
}
test('los proyectos se exportan, se importan y cuentan como evidencia', () => {
  const original = demo()
  const second = {
    ...project,
    name: 'Faro',
    tech: 'React',
    dates: '',
    link: '',
  }
  original.projects = [project, second]
  const lines = buildLines(original)
  const titles = lines.filter(([k]) => k === 'heading').map(([, v]) => v)
  assert.deepEqual(titles.slice(1, 4), [
    'Experiencia laboral',
    'Proyectos',
    'Educación',
  ])
  const { cv, pending } = importResume(lines.map(([, v]) => v).join('\n'))
  assert.deepEqual(cv.projects, original.projects)
  assert.deepEqual(cv.work, original.work)
  assert.equal(pending, '')
  original.terms = 'Leaflet, NestJS'
  const r = analyze(original)
  assert.equal(r.evidence[0].source, 'Ruta Verde')
  assert.equal(r.mentioned[0].source, 'Proyecto')
  assert.equal(sections[r.mentioned[0].section][2], 'projects')
  const sent = prepare(original).cv
  assert.match(sent, /Integré mapas/)
  assert.doesNotMatch(sent, /ruta\.example/)
})
test('importa proyectos escritos en una línea y sus tecnologías', () => {
  const { cv } = importResume(`Proyectos
Ruta Verde — NestJS, Vue 3: planificador de viajes con mapas y una API propia para ciclistas,
con avisos diarios.
Faro — Vue 3: panel de mediciones.
Agenda
• Coordina turnos.
Tecnologías: React, Node.js
Educación
Ingeniería | Universidad Central | 2020`)
  assert.deepEqual(
    cv.projects.map((p) => [p.name, p.tech, p.body]),
    [
      [
        'Ruta Verde',
        'NestJS, Vue 3',
        'planificador de viajes con mapas y una API propia para ciclistas, con avisos diarios.',
      ],
      ['Faro', 'Vue 3', 'panel de mediciones.'],
      ['Agenda', 'React, Node.js', 'Coordina turnos.'],
    ],
  )
  assert.equal(cv.edu.length, 1)
})
test('el espaciado ajustado reúne cada entrada en una línea y se puede reimportar', async () => {
  const original = demo()
  original.projects = [project]
  original.design.spacing = 'ajustado'
  const lines = buildLines(original, true)
  assert.ok(!lines.some(([kind]) => kind === 'position' || kind === 'meta'))
  assert.deepEqual(
    lines.find(([kind]) => kind === 'entry'),
    ['entry', 'Desarrolladora Frontend — Nube Digital\tMar 2023 – Actualidad'],
  )
  const text = lines.map(([, v]) => v.replace('\t', ' ')).join('\n')
  const { cv } = importResume(text)
  for (const key of ['work', 'edu', 'projects'])
    assert.deepEqual(cv[key], original[key], key)
  const { unzipSync, strFromU8 } = await import('fflate')
  const blob = makeWord(lines, original.design)
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()))
  const xml = strFromU8(files['word/document.xml'])
  assert.match(xml, /Nube Digital<\/w:t><\/w:r><w:r>.*?<w:tab\/>.*?Mar 2023/)
  assert.match(xml, /w:left="737"/)
})
test('convierte el espaciado de los CV anteriores', () => {
  const old = (compact) => ({
    ...demo(),
    design: { template: 'moderno', compact },
  })
  assert.equal(parseResume(old(true)).design.spacing, 'compacto')
  assert.equal(parseResume(old(false)).design.spacing, 'normal')
  const cv = demo()
  cv.design.spacing = 'ajustado'
  assert.equal(parseResume(cv).design.spacing, 'ajustado')
})
test('abre los CV guardados antes de Proyectos y valida los nuevos', () => {
  const { projects, ...old } = demo()
  assert.deepEqual(parseResume(old), demo())
  const cv = { ...demo(), projects: [project] }
  assert.deepEqual(parseResume(cv).projects, [project])
  assert.notEqual(parseResume(cv).projects[0], project)
  assert.throws(() => parseResume({ ...cv, projects: [{ name: 'X' }] }))
  assert.equal(checks(cv).length, sections.length)
  assert.equal(checks(cv)[sectionIndex('projects')], true)
})
test('reconoce títulos combinados, cursos en lista y la ciudad junto al contacto', () => {
  const { cv, pending } = importResume(`Ana Lagos Rivera
Desarrolladora Full Stack | Python, Flask, Vue, Node.js
Santiago, Chile | Teléfono: +56 9 0000 0000 | Correo: ana@example.com
LinkedIn: https://www.linkedin.com/in/ana-demo | GitHub:
https://github.com/ana-demo
Proyectos Destacados
Ruta Verde | Vue, Node.js | 2026
• Planificador de viajes en bicicleta.
• Repositorio: https://github.com/ana-demo/ruta
Otros proyectos: Agenda Escolar (Python, Flask, MySQL, 2023 – 2024) y un Gestor de
Solicitudes Internas (PHP, MySQL, 2021).
Habilidades Técnicas
• Lenguajes: Python, JavaScript
• Herramientas: Docker, Git
Educación y Certificaciones
• Analista Programadora Computacional | Instituto Profesional Central | Titulada |
Octubre 2016
• Fundamentos de la nube | Academia Norte | 2026
• Vue: de cero a experta | Academia Sur | 46 horas | En curso (2026)
• Flask con Python 3 | Academia Sur | 34 horas
Idiomas
Español: nativo | Inglés: básico`)
  assert.equal(
    cv.role,
    'Desarrolladora Full Stack | Python, Flask, Vue, Node.js',
  )
  assert.equal(cv.city, 'Santiago, Chile')
  assert.equal(
    cv.skills,
    'Lenguajes: Python, JavaScript\nHerramientas: Docker, Git',
  )
  assert.deepEqual(
    cv.edu.map((e) => [e.degree, e.school, e.dates]),
    [
      [
        'Analista Programadora Computacional',
        'Instituto Profesional Central',
        'Octubre 2016',
      ],
      ['Fundamentos de la nube', 'Academia Norte', '2026'],
      ['Vue: de cero a experta', 'Academia Sur', 'En curso (2026)'],
      ['Flask con Python 3', 'Academia Sur', ''],
    ],
  )
  assert.equal(pending, 'Titulada\n46 horas\n34 horas')
  assert.equal(cv.projects[0].link, 'https://github.com/ana-demo/ruta')
  assert.equal(cv.projects[0].body, 'Planificador de viajes en bicicleta.')
  assert.equal(cv.projects[0].dates, '2026')
  assert.equal(
    cv.projects[1].body,
    'Agenda Escolar (Python, Flask, MySQL, 2023 – 2024) y un Gestor de Solicitudes Internas (PHP, MySQL, 2021).',
  )
  assert.match(cv.langs, /Inglés: básico/)
})
test('no une párrafos de un texto sin cortes de línea', () => {
  const long = 'Lideré proyectos ' + 'con equipos diversos '.repeat(9) + 'de'
  const { cv } = importResume(
    `Perfil\n${long}\nOtro párrafo\nExperiencia\nAnalista | Norte | 2020 - 2022\n• ${long}\n• Otro logro`,
  )
  assert.equal(cv.summary.split('\n').length, 2)
  assert.equal(cv.work[0].body.split('\n').length, 2)
})
test('conserva logros, cargos y periodos de varios empleos', () => {
  const { cv } = importResume(
    'Experiencia laboral\nAnalista - Norte - 2023 - Actualidad\nPreparé informes.\nDesarrolladora\nSur\n2020–2022\n• Automaticé pagos\nIdiomas: Inglés B2',
  )
  assert.equal(cv.work.length, 2)
  assert.equal(cv.work[0].company, 'Norte')
  assert.equal(cv.work[1].role, 'Desarrolladora')
  assert.equal(cv.work[1].company, 'Sur')
  assert.equal(cv.langs, 'Inglés B2')
})
test('la reescritura filtra cifras falsas, tecnologías nuevas, duplicados y contactos', () => {
  const source = 'Desarrollé 3 sitios web con Vue.'
  const good = 'Construí 3 sitios con Vue.'
  assert.deepEqual(verifyRewrite({ items: [good, good] }, source), [good])
  for (const bad of [
    source,
    good.replace('3', '4'),
    good.replace('3', '3%'),
    good.replace('Vue', 'React'),
    good + ' a@example.com',
    null,
  ]) {
    assert.throws(() => verifyRewrite({ items: [bad] }, source))
  }
  assert.ok(rewriteIssue(source, 'oferta'))
  assert.ok(rewriteIssue('a'.repeat(2501), ''))
  assert.ok(rewriteIssue('correo privado ejemplo@example.org', ''))
})
test('la reescritura envía solo el fragmento, comparte cupo y devuelve reservas fallidas', async () => {
  const db = fakeDb()
  const req = {
    cv: 'Hice 3 sitios web con Vue.',
    mode: 'experience',
    offer: '',
    name: 'privado',
  }
  const choice = 'Desarrollé 3 sitios con Vue.'
  let calls = 0,
    content
  const ai = {
    run: async (_, options) => {
      calls++
      content = JSON.parse(options.messages[1].content)
      return { response: JSON.stringify({ items: [choice] }) }
    },
  }
  const run = (payload, model = ai) => endpoint(payload, model, undefined, db)
  assert.equal((await run({ ...req, token: 'fail' })).status, 403)
  assert.equal((await run({ ...req, offer: 'privado' })).status, 400)
  assert.equal(calls, 0)
  assert.equal(
    (
      await run(req, {
        run: async () => ({
          response: { items: ['Implementé 7 sitios con Vue.'] },
        }),
      })
    ).status,
    502,
  )
  assert.equal(db.rows.size, 0)
  const result = await run(req)
  assert.equal(result.status, 200)
  assert.deepEqual((await result.json()).items, [choice])
  assert.deepEqual(content, { texto: req.cv })
  assert.equal((await run({ ...req, mode: 'summary' })).status, 200)
  assert.equal(
    (
      await run(input, {
        run: async () => ({ response: { items: [exampleRows[1]] } }),
      })
    ).status,
    200,
  )
  assert.equal((await run(req)).status, 429)
  assert.equal(calls, 2)
})

test('recompone acentos del PDF antes de detectar el perfil y las habilidades', () => {
  const piece = (str, x) => ({
    str,
    transform: [1, 0, 0, 1, x, 50],
    width: str.length * 5,
    height: 10,
    hasEOL: false,
  })
  const text = pageText([
    piece('Perfil profesional\nDesarrollador con m´', 0),
    piece(
      'as de 5 a˜nos de experiencia en aplicaciones m´oviles. SEO t´ecnico y equipos ´agiles.\nHabilidades T´ecnicas\nLenguajes: JavaScript, TypeScript, Python',
      0,
    ),
  ])
  const { cv } = importResume(text)
  assert.equal(
    cv.summary,
    'Desarrollador con más de 5 años de experiencia en aplicaciones móviles. SEO técnico y equipos ágiles.',
  )
  assert.equal(cv.skills, 'Lenguajes: JavaScript, TypeScript, Python')
})
test('repara mayúsculas, diéresis, i sin punto y formas Unicode descompuestas', () => {
  const s =
    '´A ´E ´I ´O ´U ˜N ´a ´e ´ı ´o ´u ˜n ¨u ¨U a\u0301 n\u0303 u\u0308 T´ ecnico'
  const fixed = 'Á É Í Ó Ú Ñ á é í ó ú ñ ü Ü á ñ ü Técnico'
  assert.equal(repairAccents(s), fixed)
  assert.equal(repairAccents(fixed), fixed)
})
test('conserva apóstrofos, símbolos técnicos, enlaces y saltos de línea', () => {
  const text =
    "O'Neil · D’Angelo · C++ · Node.js · ~npm · https://example.org/~name · 35%\n´\nantes"
  assert.equal(repairAccents(text), text)
})
