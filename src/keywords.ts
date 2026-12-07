export const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(vue|node|react|next)\.?js\b/g, '$1')
    .replace(/[^\p{L}\d+#.]+/gu, ' ')
    .replace(/\.(?!\w)/g, '')
    .trim()
    .replace(/\s+/g, ' ')
export const contains = (str: string, term: string) =>
  (' ' + str + ' ').includes(' ' + normal(term) + ' ')
const stop = new Set(
  normal(`a además al an and as años bajo be buen
buena buscamos buscando candidato capacidad cargo como con conocimiento conocimientos
contar de debe deberás del desarrollar desarrollo desde deseable deseables
deseados deseamos dinámica dominio el empresa en entre equipo es
esta estamos este excelente excluyente experience experiencia for from funciones
habilidades hasta have hay ideal idealmente in is it junto
la las lo los lugar manejo mediante menos modalidad must
muy más mínimo mínimos necesita necesitarás necesitas nivel nos nuestra
nuestro o of oferta on our para parte persona personas
por posición postular principales profesional que queremos realizar requiere required
requisitos responsabilidad responsabilidades responsable role se ser servicios será si
sin skills sobre su sus sólida tener the this tienes
titulación titulado to trabajar trabajo tu un una uno usamos
usando valoramos valoran we will with y years you your área`).split(' '),
)
export function suggest(job: string) {
  const words = job.match(/[\p{L}\d+#.]+/gu) || []
  const phrases =
    job.match(
      /accesibilidad web|gesti[oó]n de (?:proyectos|equipos|ventas)|trabajo en equipo|an[aá]lisis de datos|atenci[oó]n al cliente|control de calidad|bases de datos|servicio al cliente/gi,
    ) ?? []
  const pieces = new Set(phrases.flatMap((p) => normal(p).split(' ')))
  const freq = new Map<string, { w: string; n: number }>()
  for (const p of phrases) freq.set(normal(p), { w: p, n: 2 })
  for (let w of words) {
    w = w.replace(/\.+$/, '')
    let k = normal(w)
    if (
      !k ||
      pieces.has(k) ||
      stop.has(k) ||
      /^\d+$/.test(k) ||
      (k.length < 4 &&
        !/^(?:[A-Z][A-Z0-9+#]{1,}|C|R)$/.test(w) &&
        ![
          'sql',
          'git',
          'vue',
          'aws',
          'sap',
          'seo',
          'css',
          'c#',
          'c++',
        ].includes(k))
    )
      continue
    const obj = freq.get(k) || { w, n: 0 }
    obj.n++
    freq.set(k, obj)
  }
  return [...freq.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, 20)
    .map((x) => x.w)
    .join(', ')
}
