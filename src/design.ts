export const templates = {
  editorial: 'Editorial',
  moderno: 'Moderno',
  clasico: 'Clásico',
}
export const accents = {
  Violeta: '#6246CF',
  Azul: '#2457A4',
  Petróleo: '#106761',
  Burdeos: '#903655',
  Grafito: '#303846',
}
export const fonts = ['Arial', 'Georgia', 'Calibri'] as const
export const spacings = {
  normal: 'Normal',
  compacto: 'Compacto',
  ajustado: 'Ajustado',
}
export type Spacing = keyof typeof spacings
export type Design = {
  template: keyof typeof templates
  accent: keyof typeof accents
  font: (typeof fonts)[number]
  spacing: Spacing
}
export const initialDesign = (): Design => ({
  template: 'editorial',
  accent: 'Violeta',
  font: 'Arial',
  spacing: 'normal',
})
// Márgenes de la hoja en milímetros, compartidos por PDF y Word.
export function pageMargins(style: Design) {
  return style.spacing === 'ajustado' ? { y: 11, x: 13 } : { y: 16, x: 17 }
}
export function headlineFont(style: Design) {
  if (style.template === 'editorial') return 'Georgia'
  if (style.template === 'clasico') return 'Times New Roman'
  return style.font
}
