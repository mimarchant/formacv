<script setup lang="ts">
import Icon from './Icon.vue'
import CoverArt from './CoverArt.vue'
defineProps<{ resume: boolean }>()
defineEmits<{
  start: []
  editor: []
  show: [mode: 'importCV' | 'audit' | 'upload' | 'adapt' | 'versions']
}>()
const actions = [
  [
    'start',
    'pen',
    'Crear mi CV',
    'Completa tus datos, elige un diseño y descarga tu CV en Word o PDF.',
  ],
  [
    'audit',
    'scan',
    'Evaluar mi CV',
    'Recibe un puntaje y sugerencias de la IA sin tener una oferta.',
  ],
  [
    'upload',
    'target',
    'Comparar con una oferta',
    'Descubre qué requisitos cubres y cuáles te falta demostrar.',
  ],
  [
    'adapt',
    'file',
    'Adaptar mi CV',
    'Crea una copia para una postulación y ajústala sin perder el original.',
  ],
] as const
const questions = [
  [
    '¿Qué significa el puntaje de mi CV?',
    'La IA revisa 20 criterios de lectura ATS, redacción, logros, perfil y organización. Cada criterio con evidencia suma 5 puntos. Puedes revisar las citas y decidir qué cambiar. Es una orientación sobre el texto y no garantiza pasar un filtro de selección.',
  ],
  [
    '¿Puedo usar un CV que ya tengo?',
    'Sí. Sube un PDF con texto, un archivo DOCX o pega el contenido. Revisa los datos detectados y crea una copia editable sin gastar cupo. Puedes mejorar el perfil o los logros con IA desde el editor.',
  ],
  [
    '¿Dónde se guardan mis datos?',
    'Tus borradores se guardan en este navegador. Puedes descargar un respaldo desde Mis CV. Los archivos se leen en tu dispositivo. Al confirmar una solicitud de IA, se envía el texto que revisaste a Cloudflare Workers AI. Elimina los datos sensibles antes de enviarlo.',
  ],
  [
    '¿Cuántos análisis puedo hacer?',
    'La reescritura, la evaluación y la comparación con IA comparten un límite de 3 análisis al día por navegador y 9 por red. Si el informe sigue guardado en este navegador, puedes volver a verlo durante 24 horas sin gastar otro análisis.',
  ],
]
</script>
<template>
  <div class="home" id="inicio">
    <div class="bar">
      <div class="wrap top">
        <a href="#inicio" class="logo"
          ><img src="/favicon.svg" alt="" width="35" height="35" /><span
            >Forma<b>CV</b></span
          ></a
        >
        <div role="navigation" aria-label="Inicio" class="links">
          <a href="#herramientas">Herramientas</a
          ><a href="#como-funciona">Cómo funciona</a
          ><a href="#preguntas">Preguntas frecuentes</a>
        </div>
        <div class="access">
          <button @click="$emit('show', 'versions')">
            <Icon name="folder" />Mis CV</button
          ><button class="outline" @click="$emit('editor')">
            {{ resume ? 'Continuar editando' : 'Ir al editor' }}
            <Icon name="arrow" />
          </button>
        </div>
      </div>
    </div>
    <div role="main">
      <div class="wrap hero">
        <div class="copy">
          <div class="eyebrow">
            <Icon name="spark" /> Asistente de currículum con IA
          </div>
          <h1>Tu experiencia,<br /><em>mejor contada.</em></h1>
          <p>
            Crea tu currículum, descubre qué mejorar con IA y adáptalo a cada
            oferta laboral.
          </p>
          <div class="buttons">
            <button class="primary" @click="$emit('start')">
              Crear mi CV <Icon name="arrow" /></button
            ><button class="outline" @click="$emit('show', 'audit')">
              <Icon name="scan" />Evaluar mi CV
            </button>
          </div>
          <button class="importLink" @click="$emit('show', 'importCV')">
            <Icon name="upload" />Importar un CV en PDF, Word o texto
          </button>
        </div>
        <CoverArt />
      </div>
      <div class="band">
        <div class="wrap" id="herramientas">
          <h2>¿Qué quieres hacer hoy?</h2>
          <div class="tiles">
            <button
              v-for="[key, icon, title, desc] in actions"
              :key="key"
              @click="key === 'start' ? $emit('start') : $emit('show', key)"
            >
              <i><Icon :name="icon" /></i><Icon name="arrow" /><strong>{{
                title
              }}</strong
              ><span>{{ desc }}</span>
            </button>
          </div>
        </div>
      </div>
      <div class="wrap info">
        <div id="como-funciona">
          <h2>Cómo funciona</h2>
          <ol>
            <li>Escribe tu CV en el editor o sube uno para revisarlo.</li>
            <li>Evalúa el texto con IA o compáralo con una oferta.</li>
            <li>
              Aplica las sugerencias que reflejen tu experiencia y guarda una
              versión para cada cargo.
            </li>
          </ol>
        </div>
        <div id="preguntas">
          <h2>Preguntas frecuentes</h2>
          <details v-for="[q, a] in questions" :key="q">
            <summary>{{ q }}<Icon name="chev" /></summary>
            <p>
              {{ a }}
              <a
                v-if="q === '¿Dónde se guardan mis datos?'"
                href="#privacidad"
                class="privacyMore"
                >Leer sobre privacidad</a
              >
            </p>
          </details>
        </div>
      </div>
    </div>
    <div class="wrap foot">
      <b>FormaCV</b><a href="#privacidad">Privacidad</a
      ><a href="#inicio">Volver arriba ↑</a>
    </div>
  </div>
</template>
<style scoped>
.home {
  color: #1d2039;
  background: white;
  --ink: #575e77;
}
.wrap {
  width: min(1160px, 90%);
  margin: auto;
}
a {
  color: inherit;
  text-decoration: none;
}
a:hover {
  color: var(--violet);
}
.bar {
  border-bottom: 1px solid #ececf4;
}
.top,
.logo,
.links,
.access,
.buttons,
small,
.eyebrow,
.foot {
  display: flex;
  align-items: center;
}
.top,
.foot {
  justify-content: space-between;
  height: 80px;
}
.logo {
  font-size: 26px;
  letter-spacing: -1.4px;
  font-weight: 750;
  gap: 9px;
}
.logo b,
em,
.outline {
  color: var(--violet);
}
.links,
.foot {
  font-size: 14px;
  font-weight: 550;
  color: #484d66;
  gap: 32px;
}
.access {
  gap: 16px;
}
.outline {
  border: 1px solid #cfc5fb;
  padding: 11px 17px;
}
.outline:hover {
  background: #f6f4ff;
  border-color: var(--violet);
}
.importLink {
  font-size: 14px;
  color: #5438b8;
  padding: 6px 0;
  gap: 8px;
}
.importLink:hover {
  text-decoration: underline;
  background: transparent;
}
@media (max-width: 760px) {
  .importLink {
    margin: auto;
  }
}
.hero {
  display: grid;
  grid-template-columns: 52% 48%;
  align-items: center;
  padding: 38px 0 46px;
}
.copy {
  padding: 20px 0;
}
.eyebrow {
  gap: 7px;
  font-size: 14px;
  font-weight: 650;
  color: #5837ca;
}
h1 {
  font-size: clamp(44px, 5.35vw, 76px);
  font-weight: 760;
  line-height: 1.06;
  letter-spacing: -0.061em;
  margin: 18px 0 21px;
}
em {
  font-style: normal;
}
.copy p {
  max-width: 475px;
  color: var(--ink);
  font-size: clamp(17px, 1.48vw, 21px);
  line-height: 1.55;
  letter-spacing: -0.015em;
}
.buttons {
  gap: 14px;
  margin: 30px 0 18px;
}
.buttons button {
  font-size: 16px;
  height: 52px;
  padding: 0 25px;
  gap: 12px;
  border-radius: 11px;
}
.buttons .primary {
  box-shadow: 0 5px 12px #5632c824;
}
.buttons .outline {
  color: #292b43;
  border-color: #d4d5e4;
}
small {
  color: var(--ink);
  gap: 8px;
  font-size: 13px;
}
small svg {
  color: #188260;
  width: 16px;
}
.band {
  background: #f7f8fd;
  padding: 44px 0 58px;
  border-block: 1px solid #eff0f7;
}
h2 {
  font-size: clamp(26px, 2.35vw, 34px);
  letter-spacing: -0.045em;
  line-height: 1.2;
  margin: 0 0 26px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
}
.tiles button {
  background: white;
  display: grid;
  grid-template-columns: 1fr auto;
  text-align: left;
  align-content: start;
  gap: 9px;
  border: 1px solid #e2e4ef;
  border-radius: 17px;
  padding: 23px;
  box-shadow: 0 3px 8px #24275504;
  transition:
    transform 0.2s,
    border-color 0.2s;
}
.tiles button:hover {
  transform: translateY(-3px);
  border-color: #b1a0f2;
}
.tiles i {
  background: #efebff;
  color: #6640dc;
  padding: 11px;
  border-radius: 13px;
  justify-self: start;
}
.tiles i svg {
  width: 24px;
  height: 24px;
}
.tiles button:nth-child(2) i {
  background: #ddf7ee;
  color: #0b8062;
}
.tiles button:nth-child(3) i {
  background: #e6efff;
  color: #3062c9;
}
.tiles button:nth-child(4) i {
  background: #fff1d7;
  color: #ad6010;
}
.tiles button > svg {
  color: #737893;
}
.tiles strong,
.tiles span {
  grid-column: 1/-1;
}
.tiles strong {
  font-size: clamp(17px, 1.4vw, 20px);
  letter-spacing: -0.035em;
  margin-top: 10px;
}
.tiles span,
.info p,
li {
  font-size: 15px;
  line-height: 1.55;
  color: var(--ink);
  font-weight: 400;
}
.info {
  display: grid;
  grid-template-columns: 4fr 5fr;
  gap: 10%;
  padding: 72px 0;
}
ol {
  padding: 0;
  counter-reset: steps;
}
li {
  display: flex;
  gap: 14px;
  align-items: start;
  margin-bottom: 20px;
}
li:before {
  content: counter(steps);
  counter-increment: steps;
  background: var(--pale);
  color: var(--violet);
  border-radius: 50%;
  min-width: 30px;
  text-align: center;
  line-height: 30px;
  font-weight: 700;
}
.privacyMore {
  color: #5438b8;
  text-decoration: underline;
}
details,
.foot {
  border-top: 1px solid var(--border);
}
summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  font-weight: 600;
  padding: 17px 0;
}
summary::-webkit-details-marker {
  display: none;
}
details[open] svg {
  transform: rotate(180deg);
}
.info p {
  padding-bottom: 18px;
}
@media (max-width: 1000px) {
  .links {
    display: none;
  }
  .tiles {
    grid-template-columns: repeat(2, 1fr);
  }
  .buttons button {
    padding: 0 15px;
    font-size: 15px;
  }
  .info {
    gap: 6%;
  }
}
@media (max-width: 760px) {
  .hero,
  .info {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .copy {
    text-align: center;
    padding: 0;
  }
  .hero {
    padding: 39px 0 24px;
  }
  .eyebrow,
  .buttons,
  small {
    justify-content: center;
  }
  .hero .scene {
    width: min(90%, 380px);
    margin: 20px auto 0;
  }
  .copy p {
    margin: auto;
  }
  .top {
    height: 66px;
  }
  .access {
    gap: 3px;
  }
  .access button {
    font-size: 13px;
    padding: 8px;
    gap: 5px;
  }
  .access .outline svg {
    display: none;
  }
  .logo {
    font-size: 21px;
    gap: 5px;
  }
  .logo img {
    width: 29px;
    height: auto;
  }
  h1 {
    font-size: clamp(37px, 11vw, 58px);
    margin: 16px 0;
  }
  .buttons {
    gap: 9px;
    margin: 23px 0 15px;
  }
  .buttons button {
    padding: 0 12px;
    gap: 7px;
    height: 47px;
    font-size: 14px;
  }
  .info {
    padding: 42px 0;
    gap: 24px;
  }
  .band {
    padding: 30px 0;
  }
  .tiles {
    gap: 12px;
  }
  small {
    font-size: 12px;
    gap: 5px;
  }
}
@media (max-width: 560px) {
  .tiles {
    grid-template-columns: 1fr;
  }
  .tiles button {
    grid-template-columns: auto 1fr auto;
    gap: 5px 13px;
    padding: 17px;
  }
  .tiles i {
    grid-row: 1/3;
    align-self: start;
  }
  .tiles strong,
  .tiles span {
    grid-column: 2;
    margin: 0;
  }
  .tiles button > svg {
    grid-column: 3;
    grid-row: 1/3;
  }
  .tiles span {
    font-size: 14px;
  }
  .tiles strong {
    font-size: 18px;
  }
  .tiles i {
    padding: 8px;
  }
}
@media (max-width: 375px) {
  .access svg,
  .buttons svg {
    display: none;
  }
  .buttons button {
    padding: 0 9px;
  }
  .access button {
    font-size: 12px;
  }
  .access {
    gap: 0;
  }
}
</style>
