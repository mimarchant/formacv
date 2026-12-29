import { initialDesign, type Design } from './design'
export interface Job {
  role: string
  company: string
  dates: string
  body: string
}
export interface Project {
  name: string
  tech: string
  dates: string
  link: string
  body: string
}
export interface Study {
  degree: string
  school: string
  dates: string
}
export interface Resume {
  design: Design
  title: string
  demo?: boolean
  name: string
  role: string
  email: string
  phone: string
  city: string
  link: string
  summary: string
  work: Job[]
  projects: Project[]
  edu: Study[]
  skills: string
  langs: string
  extra: string
  job: string
  terms: string
}
export const blank = (): Resume => ({
  design: initialDesign(),
  title: 'Mi currículum',
  name: '',
  role: '',
  email: '',
  phone: '',
  city: '',
  link: '',
  summary: '',
  work: [],
  projects: [],
  edu: [],
  skills: '',
  langs: '',
  extra: '',
  job: '',
  terms: '',
})
export const demo = (): Resume => ({
  ...blank(),
  demo: true,
  name: 'Valentina Soto',
  role: 'Desarrolladora Frontend',
  email: 'v.soto@example.com',
  phone: '+56 9 0000 0000',
  city: 'Santiago, Chile',
  link: 'linkedin.com/in/vsoto-demo',
  summary:
    'Desarrolladora frontend con 5 años de experiencia en aplicaciones web para comercio electrónico y servicios financieros. Especializada en React, TypeScript y accesibilidad web. Me enfoco en crear interfaces rápidas y fáciles de usar.',
  work: [
    {
      role: 'Desarrolladora Frontend',
      company: 'Nube Digital',
      dates: 'Mar 2023 – Actualidad',
      body: 'Reduje el tiempo de carga del catálogo en un 35% mediante carga diferida de imágenes y división del código.\nDesarrollé una biblioteca de 28 componentes reutilizables con React y TypeScript junto al equipo de diseño.\nImplementé pruebas con Jest para los flujos de registro y pago.',
    },
    {
      role: 'Desarrolladora Web',
      company: 'Estudio Norte',
      dates: 'Ene 2021 – Feb 2023',
      body: 'Construí sitios responsivos con JavaScript, HTML y CSS para 12 clientes.\nMejoré la navegación por teclado y el contraste en el portal de clientes.',
    },
  ],
  edu: [
    {
      degree: 'Ingeniería en Informática',
      school: 'Universidad de Santiago de Chile',
      dates: '2016 – 2020',
    },
  ],
  skills:
    'React, TypeScript, JavaScript, HTML, CSS, Git, Jest, Figma, APIs REST',
  langs: 'Español nativo, inglés avanzado (C1)',
})
export const sections = [
  ['user', 'Datos personales', 'name'],
  ['file', 'Perfil profesional', 'summary'],
  ['bag', 'Experiencia laboral', 'work'],
  ['folder', 'Proyectos', 'projects'],
  ['cap', 'Educación', 'edu'],
  ['star', 'Habilidades', 'skills'],
  ['globe', 'Idiomas', 'langs'],
  ['file', 'Certificaciones y cursos', 'extra'],
] as const
export const sectionIndex = (key: (typeof sections)[number][2]) =>
  sections.findIndex((section) => section[2] === key)
