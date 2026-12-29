# FormaCV

Editor de currículums en español con Vue 3, Composition API, TypeScript y Vite. La edición, la comparación literal y la exportación se ejecutan en el navegador. El informe opcional de compatibilidad usa Cloudflare Workers AI.

## Desarrollo

Usa Node.js 20.19+ de la rama 20 o 22.12+ y npm. Desde la carpeta que contiene package.json, ejecuta:

```sh
npm ci
npm run dev
```

Abre la dirección que muestra Vite. Para verificar tipos y generar la versión de producción, ejecuta `npm run build`. Sirve el resultado con `npm run preview`. Para publicar en un alojamiento estático, usa el contenido de `dist/`.

Ejecuta `npm test` para comprobar el orden de lectura, las coincidencias y la generación de Word.

## Uso

Pulsa **Borrar ejemplo** para reemplazar el perfil ficticio. Registra cada logro en una línea distinta. La pestaña **Revisión ATS** propone términos de la oferta según su frecuencia. Puedes corregirlos y agregar frases separadas por comas. La comparación ignora diferencias de mayúsculas y tildes, pero puede omitir sinónimos. No pronostica decisiones de contratación.

En **Diseño** puedes cambiar la plantilla, la tipografía del cuerpo, el color y el espaciado. Las tres variantes mantienen una sola columna. El espaciado **Ajustado** reduce márgenes y texto, y reúne cargo, empresa y fecha en una línea. La vista previa usa las medidas del PDF e indica cuántas páginas ocupa. En Word puede variar. Los encabezados y saltos de página pueden variar según el procesador de texto y las fuentes disponibles. En **Revisión ATS**, selecciona una sección para volver directamente a sus campos. Si personalizas los términos, puedes recuperar la lista automática con **Volver a sugerir términos**.

En **Descargar CV**, elige Word o usa la impresión del navegador para guardar un PDF en A4. Desactiva encabezados y pies de página. Revisa los saltos de página en la vista de impresión.

## Versiones por oferta

Desde **Adaptar a una oferta**, elige el CV de origen, nombra la copia y pega la descripción del cargo. Prueba la oferta de ejemplo para ver qué términos aparecen en logros, cuáles figuran en otras secciones y cuáles faltan. Abre cada coincidencia en los logros para leer la línea correspondiente.

**Priorizar logros y habilidades** ordena las líneas de cada empleo y las habilidades separadas por comas según las coincidencias. Puedes deshacer el cambio antes de editar esos campos o salir de la versión. El CV base se mantiene intacto.

En **Mis CV** puedes duplicar, abrir, eliminar copias y registrar el estado de cada postulación. El navegador guarda las versiones en localStorage y migra el borrador anterior al CV base. Cada dirección y navegador tiene su propio almacenamiento. Evita editar en varias pestañas a la vez.

Usa **Respaldar** para guardar un JSON por versión antes de borrar datos del navegador o cambiar de equipo. Incluye datos personales, diseño y oferta. Guárdalo en privado. **Importar respaldo de FormaCV** crea una copia en estado Preparando.

## Analizar un CV existente

En **Contenido** o **Revisión ATS**, elige **Analizar un CV existente**. Selecciona o arrastra un PDF con texto seleccionable (hasta 15 páginas) o un archivo de Word .docx de hasta 5 MB. También puedes pegar el texto. El lector procesa el documento en el navegador y no modifica los borradores. Al cerrar la ventana se descarta el texto temporal.

Revisa el orden de lectura, especialmente en documentos con columnas o tablas. En Word se lee el cuerpo principal. Los encabezados, pies e imágenes pueden quedar fuera. Los escaneos sin texto requieren transcripción u OCR externo. Se ocultan automáticamente algunos datos de contacto. Revisa nombres y datos privados que aún aparezcan. Puedes editar el texto antes de enviarlo y reducirlo si supera los 10.000 caracteres.

Pega la oferta o revisa la que ya estaba en el CV activo. **Enviar y analizar con IA** envía los textos revisados y utiliza las mismas protecciones, cuota y caché que el editor. El archivo original permanece en tu equipo. El análisis evalúa el contenido textual, no el diseño del archivo.

## Compatibilidad con IA

En **Revisión ATS**, pega una oferta, abre **Revisar datos para el análisis** y revisa los dos textos editables. Solo se envían al pulsar **Enviar y analizar con IA**. Al partir del editor se omiten los campos de identidad, contacto, empleadores e instituciones. La limpieza automática puede dejar datos personales en el texto libre. El informe se puede volver a abrir durante 24 horas en el mismo navegador. Se excluye de la exportación y del respaldo.

El modelo extrae hasta ocho requisitos prioritarios. La función verifica que cada requisito y cita aparezcan en la oferta y el CV respectivos. El navegador pondera los excluyentes con 3, los obligatorios con 2 y los demás con 1. Una coincidencia parcial aporta la mitad y la ausencia de evidencia no aporta puntos. El resultado depende de los requisitos identificados y puede contener errores de interpretación.

### Desarrollo y despliegue

La aplicación en Pages usa los bindings `AI` y `QUOTAS` (D1) de `wrangler.jsonc`. Guarda `TURNSTILE_SECRET` como secreto cifrado en cada entorno. El widget en `src/TurnstileCheck.vue` usa únicamente la clave pública. Permite el dominio de Pages y comprueba la acción y el host en Siteverify. Los errores de configuración bloquean el acceso a la IA. Para desarrollo usa Wrangler Pages con D1 local y un widget de desarrollo independiente. Nunca subas claves privadas a Git. Las llamadas a Workers AI consumen cuota.

### Límite y caché

- El límite es de tres informes nuevos por navegador y día UTC. Una cookie aleatoria firmada, Secure y HttpOnly, identifica el navegador durante 30 días. Sin cuentas, cambiar de navegador o borrar cookies puede cambiar la identidad. Por eso hay un máximo adicional de nueve por IPv4 o prefijo IPv6 /64. Los usuarios de una red compartida pueden alcanzar ese límite entre todos.
- D1 crea automáticamente la tabla al recibir el primer análisis verificado. Una sentencia condicional reserva un cupo antes de llamar al modelo. Los fallos y resultados vacíos lo liberan. Se guardan el día, un identificador de reserva y dos códigos HMAC diarios. Las filas anteriores se eliminan al recibir nuevas solicitudes verificadas. Ningún texto ni IP en claro se almacena en D1.
- El navegador busca el informe antes de enviar datos. La clave depende de los dos textos exactos revisados. La caché usa AES-GCM con una clave derivada de esos textos, expira a las 24 h y se limpia al abrir el editor o guardar otro resultado. Quien tenga acceso a ambos textos en el navegador puede reconstruir la clave. Usa **Borrar informes guardados en este navegador** para vaciarla. El borrado no restablece la cuota.
- Para probarlo, analiza el ejemplo, vuelve a revisar los mismos textos y abre el informe guardado. Cambia la oferta y comprueba que vuelve a aparecer Turnstile. El cuarto análisis nuevo debe recibir HTTP 429 hasta las 00:00 UTC. Los informes en caché siguen disponibles.

## Código

- `src/DesignPanel.vue` y `src/design.ts` definen la apariencia compartida con Word y PDF.
- `src/portfolio.ts` y `src/MyResumes.vue` gestionan versiones y respaldos.
- `src/OfferForm.vue` y `src/match.ts` permiten adaptar el CV y comparar logros.
- `src/App.vue` controla el documento activo, la navegación y las descargas.
- `src/ResumeEditor.vue` contiene los formularios y la gestión de entradas.
- `src/ResumePreview.vue` ajusta la vista previa al espacio disponible.
- `src/AtsReview.vue` presenta los campos pendientes y las coincidencias.
- `src/defaults.ts` define los tipos, el perfil vacío y los ejemplos ficticios.
- `src/resume.ts` comparte el orden del contenido entre vista previa y exportación.
- `src/Privacy.vue` contiene la página `/#privacidad`. Actualízala si cambia el tratamiento de datos.
- `src/contact.ts` define el nombre y correo públicos. Si alguno está vacío, la sección de contacto no se muestra.
- `src/keywords.ts` extrae y normaliza términos.
- `src/docx.ts` genera en memoria el documento de Word.

## Prueba manual

1. Cambia el nombre, recarga y comprueba que persiste.
2. Usa el ejemplo y compara «React, TypeScript, Angular, SQL». Debe detectar dos de los cuatro términos.
3. Agrega y reordena dos empleos. Verifica el orden en la vista previa y el archivo Word.
4. Abre la vista de impresión y revisa que solo aparezca el documento.


## Portada y evaluación general

La portada ofrece cuatro recorridos. Crear abre un documento en blanco, evaluar revisa el texto sin una vacante, comparar contrasta el CV con una oferta y adaptar abre una copia editable. El editor sigue disponible en `/#editor`. Los borradores se guardan en el navegador.

La evaluación usa `POST /api/compatibilidad` con `mode: "audit"`, `cv`, `offer: ""` y el token de Turnstile. Comparte la cuota diaria de la comparación y utiliza una clave de caché separada. No requiere nuevos servicios ni migraciones.

El modelo recibe líneas numeradas y devuelve cuatro referencias por cada una de las cinco áreas de `src/audit.ts`. Cero indica falta de evidencia. Cada referencia válida suma cinco puntos. La aplicación comprueba los índices y muestra el texto original para revisar la interpretación de la IA. El resultado es orientativo y no mide el diseño visual ni predice la decisión de un reclutador o un ATS.

## Importar y mejorar

Importar un CV desde la portada o el editor usa la misma lectura local de PDF y DOCX que la evaluación. También acepta texto pegado. La detección local busca encabezados en español e inglés, contactos, periodos, cargos, estudios y habilidades. Conviene revisar las columnas, los periodos y el texto sin asignar antes de crear una copia. En el informe de un archivo se puede iniciar la importación desde su texto original. Los escaneos requieren texto seleccionable u OCR previo. Los proyectos se separan en nombre, tecnologías, enlace, periodo y descripción.

En Perfil profesional o Logros y responsabilidades, Mejorar con IA permite revisar un fragmento de 15 a 2.500 caracteres y solicitar hasta dos propuestas con una sola consulta. La API usa los modos `summary` y `experience`, Turnstile y la misma cuota diaria. Solo pasa ese fragmento al modelo. Valida las cifras y descarta algunas tecnologías nuevas, pero el usuario debe comprobar los hechos. Las alternativas se guardan en la caché local cifrada por 24 horas. Deshacer está disponible en la edición actual mientras el texto aplicado siga intacto. No se necesitan migraciones.
