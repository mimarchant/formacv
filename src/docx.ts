import {
  accents,
  headlineFont,
  initialDesign,
  pageMargins,
  type Design,
} from './design'
import type { Line } from './resume'
const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
// Small uncompressed ZIP container for an Office Open XML document.
function archive(files: Record<string, string>) {
  const enc = new TextEncoder(),
    local = [],
    central = []
  let offset = 0
  const num = (v: number, n = 4) =>
    Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255)
  for (const [path, xml] of Object.entries(files)) {
    const name = enc.encode(path),
      data = enc.encode(xml)
    let crc = -1
    for (const byte of data) {
      crc ^= byte
      for (let i = 0; i < 8; i++)
        crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
    }
    const common = [
      20,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      33,
      0,
      ...num(~crc),
      ...num(data.length),
      ...num(data.length),
      ...num(name.length, 2),
      0,
      0,
    ]
    const header = new Uint8Array([80, 75, 3, 4, ...common, ...name])
    local.push(header, data)
    central.push(
      new Uint8Array([
        80,
        75,
        1,
        2,
        20,
        0,
        ...common,
        ...Array(10).fill(0),
        ...num(offset),
        ...name,
      ]),
    )
    offset += header.length + data.length
  }
  const count = num(central.length, 2),
    end = new Uint8Array([
      80,
      75,
      5,
      6,
      0,
      0,
      0,
      0,
      ...count,
      ...count,
      ...num(central.reduce((n, x) => n + x.length, 0)),
      ...num(offset),
      0,
      0,
    ])
  return new Blob([...local, ...central, end], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
}
const decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const office = 'http://schemas.openxmlformats.org/officeDocument/2006'
const packageNs = 'http://schemas.openxmlformats.org/package/2006'
const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.'

// Estilo de Word de cada tipo de línea. Los títulos permiten navegar el
// documento y reconocer sus secciones. El texto normal no lleva estilo.
const styleIds: Record<string, string> = {
  name: 'Title',
  role: 'Subtitle',
  contact: 'Contacto',
  heading: 'Heading1',
  position: 'Heading2',
  entry: 'Heading2',
  meta: 'Detalle',
  bullet: 'ListBullet',
}
const list = '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'

// Tamaños en medios puntos y espacios en twips (1/20 de punto).
const base = {
  name: 48,
  role: 29,
  contact: 19,
  heading: 23,
  position: 23,
  meta: 20,
  body: 22,
}
const layouts = {
  normal: {
    size: base,
    after: 65,
    line: 280,
    heading: 240,
    position: 115,
  },
  compacto: {
    size: base,
    after: 35,
    line: 250,
    heading: 145,
    position: 70,
  },
  ajustado: {
    size: {
      name: 38,
      role: 23,
      contact: 18,
      heading: 20,
      position: 20,
      meta: 18,
      body: 20,
    },
    after: 12,
    line: 240,
    heading: 100,
    position: 45,
  },
}
const twips = (mm: number) => Math.round((mm * 1440) / 25.4)
const paperWidth = 11906

function stylesXml(design: Design) {
  const accent = accents[design.accent].slice(1)
  const { size, after, line, ...space } = layouts[design.spacing]
  // Fecha alineada al margen derecho.
  const tab = paperWidth - 2 * twips(pageMargins(design).x)
  const centered = design.template === 'clasico'
  const font = (name: string) => {
    const f = esc(name)
    return `<w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:eastAsia="${f}" w:cs="${f}"/>`
  }
  const run = (size: number, color: string, extra = '') =>
    `<w:rPr>${extra}<w:color w:val="${color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr>`
  const style = (id: string, name: string, pPr: string, rPr: string) =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr>${pPr}</w:pPr>${rPr}</w:style>`
  const keep = '<w:keepNext/>'
  const align = centered ? '<w:jc w:val="center"/>' : ''
  const before = (value: number) => `<w:spacing w:before="${value}"/>`
  return (
    decl +
    `<w:styles xmlns:w="${ns}"><w:docDefaults><w:rPrDefault><w:rPr>${font(design.font)}<w:lang w:val="es-CL"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="0" w:after="${after}" w:line="${line}" w:lineRule="auto"/></w:pPr>${run(size.body, '262B38')}</w:style>` +
    style(
      'Title',
      'Title',
      keep + align,
      run(
        size.name + (design.template === 'editorial' ? 4 : 0),
        '1C2134',
        font(headlineFont(design)) + '<w:b/>',
      ),
    ) +
    style('Subtitle', 'Subtitle', align, run(size.role, accent)) +
    style('Contacto', 'Contacto', align, run(size.contact, '465065')) +
    style(
      'Heading1',
      'heading 1',
      keep +
        `<w:pBdr><w:bottom w:val="single" w:sz="5" w:space="3" w:color="${accent}"/></w:pBdr>` +
        before(space.heading) +
        '<w:outlineLvl w:val="0"/>',
      run(size.heading, accent, '<w:b/><w:caps/>'),
    ) +
    style(
      'Heading2',
      'heading 2',
      keep +
        `<w:tabs><w:tab w:val="right" w:pos="${tab}"/></w:tabs>` +
        before(space.position) +
        '<w:outlineLvl w:val="1"/>',
      run(size.position, '262B38', '<w:b/>'),
    ) +
    style('Detalle', 'Detalle', keep, run(size.meta, '465065')) +
    style(
      'ListBullet',
      'List Bullet',
      list + '<w:ind w:left="260" w:hanging="210"/>',
      '',
    ) +
    '</w:styles>'
  )
}
const numberingXml =
  decl +
  `<w:numbering xmlns:w="${ns}"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="260" w:hanging="210"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`

function paragraph([kind, value]: Line) {
  const id = styleIds[kind]
  const bullet = kind === 'bullet'
  const text = (raw: string) =>
    '<w:t xml:space="preserve">' +
    esc(raw)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/\n/g, '</w:t><w:br/><w:t xml:space="preserve">') +
    '</w:t>'
  const [main, dates] =
    kind === 'entry'
      ? value.split('\t')
      : [bullet ? value.replace(/^•\s*/, '') : value]
  return (
    '<w:p>' +
    (id
      ? `<w:pPr><w:pStyle w:val="${id}"/>${bullet ? list : ''}</w:pPr>`
      : '') +
    `<w:r>${text(main)}</w:r>` +
    (dates
      ? `<w:r><w:rPr><w:b w:val="0"/></w:rPr><w:tab/>${text(dates)}</w:r>`
      : '') +
    '</w:p>'
  )
}
export function makeWord(data: Line[], design = initialDesign()) {
  const margins = pageMargins(design)
  const x = twips(margins.x),
    y = twips(margins.y)
  const part = (name: string, type: string) =>
    `<Override PartName="/word/${name}.xml" ContentType="${mime}${type}+xml"/>`
  const relation = (id: number, type: string, target: string) =>
    `<Relationship Id="rId${id}" Type="${office}/relationships/${type}" Target="${target}"/>`
  const relations = (items: string) =>
    decl +
    `<Relationships xmlns="${packageNs}/relationships">${items}</Relationships>`
  return archive({
    '[Content_Types].xml':
      decl +
      `<Types xmlns="${packageNs}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      part('document', 'document.main') +
      part('styles', 'styles') +
      part('numbering', 'numbering') +
      '</Types>',
    '_rels/.rels': relations(
      relation(1, 'officeDocument', 'word/document.xml'),
    ),
    'word/_rels/document.xml.rels': relations(
      relation(1, 'styles', 'styles.xml') +
        relation(2, 'numbering', 'numbering.xml'),
    ),
    'word/styles.xml': stylesXml(design),
    'word/numbering.xml': numberingXml,
    'word/document.xml':
      decl +
      `<w:document xmlns:w="${ns}"><w:body>` +
      data.map(paragraph).join('') +
      `<w:sectPr><w:pgSz w:w="${paperWidth}" w:h="16838"/><w:pgMar w:top="${y}" w:bottom="${y}" w:left="${x}" w:right="${x}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  })
}
export function docx(data: Line[], title: string, design = initialDesign()) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(makeWord(data, design))
  a.download = title.replace(/[\\/:*?"<>|]/g, '-') + '.docx'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
