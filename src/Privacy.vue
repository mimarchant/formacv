<script setup lang="ts">
import Icon from './Icon.vue'
import { contact } from './contact'
</script>
<template>
  <div class="privacy">
    <div class="bar">
      <a href="#inicio" class="logo" aria-label="FormaCV, volver al inicio"
        ><img src="/favicon.svg" alt="" width="32" height="32" /><span
          >Forma<b>CV</b></span
        ></a
      >
      <a href="#editor" class="toEditor">Ir al editor <Icon name="arrow" /></a>
    </div>
    <div role="main">
      <h1>Privacidad</h1>
      <p class="date">Actualizada el 29 de diciembre de 2026</p>
      <p class="lead">
        Tus CV se guardan en tu navegador y no necesitas una cuenta. El texto
        solo sale de tu dispositivo cuando confirmas una solicitud de IA.
      </p>

      <h2>Qué se guarda en tu navegador</h2>
      <ul>
        <li>
          <b>Tus CV y ofertas.</b> Quedan guardados sin cifrar hasta que los
          borres. Si compartes el computador, otra persona podría verlos.
        </li>
        <li>
          <b>Los resultados de la IA.</b> Se guardan cifrados y dejan de estar
          disponibles a las 24 horas.
        </li>
        <li>
          <b>Una cookie.</b> Se crea al abrir la verificación previa al uso de
          la IA. Contiene un identificador aleatorio que permite contar tus usos
          diarios y dura 30 días.
        </li>
      </ul>
      <p>
        Los archivos PDF y Word que importas se leen en tu dispositivo. No se
        suben a FormaCV.
      </p>

      <h2>Qué se envía al usar la IA</h2>
      <p>
        Antes de enviar, puedes revisar el texto. Al confirmar, ese texto pasa
        por nuestro servidor en Cloudflare y lo procesa un modelo de Cloudflare
        Workers AI. FormaCV no guarda el texto ni la respuesta en su base de
        datos.
      </p>
      <p>
        Cuando analizas un CV del editor, omitimos los campos de nombre,
        contacto, empresas e instituciones. Aun así, pueden quedar datos
        personales en el resto del texto. Quítalos antes de enviarlo.
      </p>
      <p>
        Cloudflare declara que no usa el contenido procesado por Workers AI para
        entrenar modelos. Puedes leer sus
        <a
          href="https://developers.cloudflare.com/workers-ai/platform/privacy/"
          target="_blank"
          rel="noopener"
          >condiciones de uso de datos</a
        >.
      </p>

      <h2>Qué se registra para controlar el límite diario</h2>
      <p>
        Por cada uso de la IA guardamos la fecha, un identificador y dos códigos
        derivados de tu cookie y de tu dirección IP. No guardamos la IP misma.
        Los códigos cambian cada día y los registros anteriores se borran cuando
        alguien vuelve a usar la IA.
      </p>

      <h2>El papel de Cloudflare</h2>
      <p>
        Cloudflare aloja el sitio y recibe datos técnicos de cada visita, como
        tu dirección IP. También entrega Turnstile, la verificación que evita
        usos automáticos de la IA. Puede procesar estos datos fuera de tu país,
        según su
        <a
          href="https://www.cloudflare.com/privacypolicy/"
          target="_blank"
          rel="noopener"
          >política de privacidad</a
        >.
      </p>
      <p>FormaCV no usa publicidad ni herramientas de analítica propias.</p>

      <h2>Cómo borrar tus datos</h2>
      <ul>
        <li>
          <b>Una versión:</b> elige «Eliminar» en Mis CV. Para vaciar el CV
          base, ábrelo y usa «Empezar de cero» en las opciones del documento.
        </li>
        <li>
          <b>Todo:</b> borra los datos de este sitio en la configuración de tu
          navegador. Esto elimina los CV, los resultados y la cookie.
        </li>
      </ul>
      <p>
        No podemos recuperar un CV borrado. Descarga antes un respaldo desde Mis
        CV si quieres conservarlo.
      </p>

      <template v-if="contact.name && contact.email">
        <h2>Responsable y contacto</h2>
        <p>
          {{ contact.name }} es responsable de FormaCV. Si tienes dudas o
          quieres hacer una solicitud sobre tus datos, escribe a
          <a :href="'mailto:' + contact.email">{{ contact.email }}</a
          >.
        </p>
      </template>
    </div>
  </div>
</template>
<style scoped>
.privacy {
  width: min(720px, 90%);
  margin: auto;
  padding-bottom: 72px;
  font-size: 16px;
  line-height: 1.65;
  color: #474d64;
}
.bar,
.logo,
.toEditor {
  display: flex;
  align-items: center;
}
.bar {
  height: 80px;
  justify-content: space-between;
}
.logo {
  gap: 9px;
  font-size: 24px;
  font-weight: 750;
  letter-spacing: -1.3px;
  color: #1d2039;
  text-decoration: none;
}
.logo b {
  color: var(--violet);
}
.toEditor {
  gap: 7px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}
a {
  color: #5438b8;
}
a:focus-visible {
  outline: 3px solid #9a82ed;
  outline-offset: 3px;
  border-radius: 4px;
}
h1,
h2,
b {
  color: #1d2039;
}
h1 {
  font-size: clamp(34px, 6vw, 46px);
  letter-spacing: -0.045em;
  line-height: 1.15;
  margin-top: 32px;
}
h2 {
  font-size: 21px;
  letter-spacing: -0.025em;
  line-height: 1.3;
  margin: 38px 0 10px;
}
.date {
  font-size: 14px;
  color: var(--muted);
  margin: 8px 0 24px;
}
.lead {
  font-size: 18px;
  color: #1d2039;
}
p + p,
ul + p {
  margin-top: 14px;
}
ul {
  margin: 0;
  padding-left: 20px;
}
li + li {
  margin-top: 9px;
}
</style>
