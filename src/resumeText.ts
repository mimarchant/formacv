// Algunos PDF dibujan el acento como un glifo independiente antes de la letra.
// NFC solo combina las marcas que siguen a su letra base.
export function repairAccents(text: string) {
  return text
    .replace(
      /´[ \t\u00a0]?([aeiouAEIOUı])/gu,
      (_, letter: string) => (letter === 'ı' ? 'i' : letter) + '\u0301',
    )
    .replace(/˜[ \t\u00a0]?([nN])/gu, '$1\u0303')
    .replace(/¨[ \t\u00a0]?([uU])/gu, '$1\u0308')
    .normalize('NFC')
}

// Repara únicamente el fragmento pegado. La edición manual conserva el cursor.
export function pasteResumeText(event: ClipboardEvent) {
  const field = event.currentTarget
  if (!(field instanceof HTMLTextAreaElement) || !event.clipboardData) return
  const raw = event.clipboardData.getData('text/plain')
  const fixed = repairAccents(raw)
  if (raw === fixed) return
  event.preventDefault()
  field.setRangeText(fixed, field.selectionStart, field.selectionEnd, 'end')
  field.dispatchEvent(new Event('input', { bubbles: true }))
}
