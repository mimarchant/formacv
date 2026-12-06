import { accents, headlineFont, initialDesign } from './design'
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
export function makeWord(data: Line[], design = initialDesign()) {
  const accent = accents[design.accent].slice(1)
  const centered = design.template === 'clasico'
  const compact = design.compact
  const decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const ps = data
    .map(([c, text]) => {
      const size =
        (
          {
            name: design.template === 'editorial' ? 52 : 48,
            role: 29,
            contact: 19,
            heading: 23,
            position: 23,
            meta: 20,
          } as Record<string, number>
        )[c] || 22
      const bold = ['name', 'heading', 'position'].includes(c),
        keep = ['heading', 'position', 'name', 'meta'].includes(c)
      const color =
        c === 'heading' || c === 'role'
          ? accent
          : c === 'name'
            ? '1C2134'
            : c === 'meta' || c === 'contact'
              ? '465065'
              : '262B38'
      const font = c === 'name' ? headlineFont(design) : design.font
      const align = centered && ['name', 'role', 'contact'].includes(c)
      const before =
        c === 'heading'
          ? compact
            ? 145
            : 240
          : c === 'position'
            ? compact
              ? 70
              : 115
            : 0
      const safe = esc(c === 'heading' ? text.toUpperCase() : text)
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
        .replace(/\n/g, '</w:t><w:br/><w:t xml:space="preserve">')
      return (
        '<w:p><w:pPr>' +
        (keep ? '<w:keepNext/>' : '') +
        (c === 'heading'
          ? '<w:pBdr><w:bottom w:val="single" w:sz="5" w:space="3" w:color="' +
            accent +
            '" /></w:pBdr>'
          : '') +
        '<w:spacing w:before="' +
        before +
        '" w:after="' +
        (compact ? 35 : 65) +
        '" w:line="' +
        (compact ? 250 : 280) +
        '"  w:lineRule="auto"/>' +
        (c === 'bullet' ? '<w:ind w:left="260" w:hanging="210"/>' : '') +
        (align ? '<w:jc w:val="center"/>' : '') +
        '</w:pPr><w:r><w:rPr><w:rFonts w:ascii="' +
        esc(font) +
        '" w:hAnsi="' +
        esc(font) +
        '"/>' +
        (bold ? '<w:b/>' : '') +
        '<w:color w:val="' +
        color +
        '"/><w:sz w:val="' +
        size +
        '"/></w:rPr><w:t xml:space="preserve">' +
        safe +
        '</w:t></w:r></w:p>'
      )
    })
    .join('')
  return archive({
    '[Content_Types].xml':
      decl +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels':
      decl +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml':
      decl +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      ps +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:bottom="900" w:left="960" w:right="960" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>',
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
