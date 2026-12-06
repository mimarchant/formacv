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
export function suggest(job: string) {
  let words = job.match(/[\p{L}\d+#.]+/gu) || [],
    stop = normal(
      'para con experiencia buscamos persona cargo trabajo empresa años equipo profesional manejo dominio conocimientos nivel deseable requisitos habilidades capacidad responsabilidad responsabilidades funciones trabajar excluyente experiencia contar debe buscamos nuestra nuestro sobre mínimo mínimos desde como entre tener será esta este bajo muy requiere realizar principales parte conocimiento experiencia mediante servicios más menos buen buena ideal lugar modalidad área posición titulado titulación oferta postular deseables desarrollar and the with experience years this role will your must have from skills required you our for',
    ).split(' ')
  let freq = new Map<string, { w: string; n: number }>()
  for (let w of words) {
    w = w.replace(/\.+$/, '')
    let k = normal(w)
    if (
      !k ||
      stop.includes(k) ||
      /^\d+$/.test(k) ||
      (k.length < 4 &&
        !/^[A-Z][A-Z0-9+#]*$/.test(w) &&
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
    let obj = freq.get(k) || { w, n: 0 }
    obj.n++
    freq.set(k, obj)
  }
  return [...freq.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, 20)
    .map((x) => x.w)
    .join(', ')
}
