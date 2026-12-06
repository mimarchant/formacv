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
export type Design = {
  template: keyof typeof templates
  accent: keyof typeof accents
  font: (typeof fonts)[number]
  compact: boolean
}
export const initialDesign = (): Design => ({
  template: 'editorial',
  accent: 'Violeta',
  font: 'Arial',
  compact: false,
})
export function headlineFont(style: Design) {
  if (style.template === 'editorial') return 'Georgia'
  if (style.template === 'clasico') return 'Times New Roman'
  return style.font
}
