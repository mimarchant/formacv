import { repairAccents } from './resumeText'
import { unzipSync } from 'fflate'
export const maxBytes = 5 * 1024 * 1024
export const maxPages = 15
const maxXml = 4 * 1024 * 1024
const maxChars = 100000
class ReadError extends Error {}
export function fileType(file: Pick<File, 'name' | 'size'>) {
  if (!file.size) throw new ReadError('El archivo está vacío.')
  if (file.size > maxBytes)
    throw new ReadError(
      'El archivo supera los 5 MB. Reduce su tamaño o pega el texto.',
    )
  const ext = file.name.toLowerCase().split('.').pop()
  if (ext !== 'pdf' && ext !== 'docx')
    throw new ReadError(
      'Usa PDF o Word (.docx). Si tienes un .doc, guárdalo como .docx.',
    )
  return ext
}
export async function wordXml(bytes: Uint8Array) {
  const path = 'word/document.xml'
  let count = 0
  const files = unzipSync(bytes, {
    filter: (entry) => {
      if (entry.name !== path) return false
      if (++count > 1 || entry.originalSize > maxXml || !entry.originalSize)
        throw new ReadError(
          'El documento Word es demasiado complejo o está dañado.',
        )
      return true
    },
  })
  const content = files[path]
  if (!content?.length || content.length > maxXml)
    throw new ReadError('No se encontró el contenido del documento Word.')
  const xml = new TextDecoder(
    content[0] === 255 ? 'utf-16le' : content[0] === 254 ? 'utf-16be' : 'utf-8',
    { fatal: true },
  ).decode(content)
  if (/<!DOCTYPE|<!ENTITY/i.test(xml))
    throw new ReadError('El documento Word contiene elementos no admitidos.')
  return xml
}
// Las viñetas de Word son formato y no aparecen en el texto del párrafo.
function isListItem(p: Element) {
  const child = (el: Element | undefined, name: string) =>
    Array.from(el?.children ?? []).find((c) => c.localName === name)
  const value = (el: Element | undefined) =>
    el?.getAttributeNS(el.namespaceURI, 'val') ?? ''
  const props = child(p, 'pPr')
  const style = value(child(props, 'pStyle'))
  if (child(props, 'outlineLvl') || /^(heading|t[ií]tulo|title)/i.test(style))
    return false
  const id = child(child(props, 'numPr'), 'numId')
  if (id) return value(id) !== '0'
  return /^(ListBullet|Listaconvietas)/i.test(style)
}
function wordText(xml: string) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (
    doc.documentElement.localName !== 'document' ||
    doc.querySelector('parsererror')
  )
    throw new ReadError('No se pudo leer el documento Word.')
  const parts: string[] = []
  const tree = doc.createTreeWalker(doc, NodeFilter.SHOW_ELEMENT)
  while (tree.nextNode()) {
    const el = tree.currentNode as Element
    if (el.namespaceURI !== doc.documentElement.namespaceURI) continue
    switch (el.localName) {
      case 'p':
        parts.push(isListItem(el) ? '\n• ' : '\n')
        break
      case 'br':
      case 'cr':
        parts.push('\n')
        break
      case 'tab':
        parts.push(' ')
        break
      case 't':
        parts.push(el.textContent ?? '')
    }
  }
  return parts.join('')
}
type Piece = {
  str: string
  transform: number[]
  width: number
  height: number
  hasEOL: boolean
}
export function pageText(items: Piece[]) {
  let last: Piece | undefined
  const result: string[] = []
  for (const item of items) {
    if (last && !last.hasEOL) {
      const gap = item.transform[4] - last.transform[4] - last.width
      const dy = Math.abs(item.transform[5] - last.transform[5])
      if (dy > Math.max(2, Math.min(last.height, item.height) * 0.5))
        result.push('\n')
      else if (gap > Math.max(0.8, item.height * 0.12)) result.push(' ')
    }
    result.push(item.str)
    if (item.hasEOL) result.push('\n')
    last = item
  }
  return repairAccents(result.join(''))
}

async function pdfText(data: Uint8Array, signal: AbortSignal) {
  const [pdf, { default: src }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  signal.throwIfAborted()
  pdf.GlobalWorkerOptions.workerSrc = src
  const task = pdf.getDocument({
    data,
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    enableXfa: false,
    stopAtErrors: false,
  })
  const cancel = () => {
    void task.destroy().catch(() => {})
  }
  signal.addEventListener('abort', cancel, { once: true })
  const pages: string[] = []
  let missing = 0
  try {
    const doc = await task.promise
    if (doc.numPages > maxPages)
      throw new ReadError(
        'El PDF supera las 15 páginas. Elige solo las páginas de tu CV.',
      )
    for (let i = 1; i <= doc.numPages; i++) {
      signal.throwIfAborted()
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      const text = pageText(
        content.items.filter(
          (item): item is Extract<typeof item, { str: string }> =>
            'str' in item,
        ),
      )
      if (!text.trim()) missing++
      pages.push(text)
      page.cleanup()
      if (pages.join('').length > maxChars)
        throw new ReadError(
          'El PDF tiene demasiado texto. Pega las secciones relevantes.',
        )
    }
    return { text: pages.join('\n\n'), missing }
  } catch (e) {
    if (e instanceof Error && e.name === 'PasswordException')
      throw new ReadError(
        'El PDF está protegido. Usa una copia sin contraseña o pega el texto.',
      )
    throw e
  } finally {
    signal.removeEventListener('abort', cancel)
    if (!signal.aborted) await task.destroy().catch(() => {})
  }
}
export async function readResume(file: File, signal: AbortSignal) {
  const type = fileType(file)
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    signal.throwIfAborted()
    const result =
      type === 'pdf'
        ? await pdfText(bytes, signal)
        : { text: wordText(await wordXml(bytes)), missing: 0 }
    const text = result.text
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t\u00a0]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    if (!text)
      throw new ReadError(
        'No se encontró texto. Si es un escaneo, usa una versión con texto seleccionable o pégalo manualmente.',
      )
    if (text.length > maxChars)
      throw new ReadError(
        'El documento tiene demasiado texto. Pega las secciones relevantes.',
      )
    return { text, missing: result.missing }
  } catch (e) {
    if (e instanceof ReadError) throw e
    throw new ReadError(
      'No se pudo leer el archivo. Comprueba el formato o pega el texto manualmente.',
    )
  }
}
