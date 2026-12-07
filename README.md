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

En **Diseño** puedes cambiar la plantilla, la tipografía del cuerpo, el color y el espaciado. Las tres variantes mantienen una sola columna. Los encabezados y saltos de página pueden variar según el procesador de texto y las fuentes disponibles. En **Revisión ATS**, selecciona una sección para volver directamente a sus campos. Si personalizas los términos, puedes recuperar la lista automática con **Volver a sugerir términos**.

En **Descargar CV**, elige Word o usa la impresión del navegador para guardar un PDF en A4. Desactiva encabezados y pies de página. Revisa los saltos de página en la vista de impresión.

## Versiones por oferta

Desde **Adaptar a una oferta**, elige el CV de origen, nombra la copia y pega la descripción del cargo. Prueba la oferta de ejemplo para ver qué términos aparecen en logros, cuáles figuran en otras secciones y cuáles faltan. Abre cada coincidencia en los logros para leer la línea correspondiente.

**Priorizar logros y habilidades** ordena las líneas de cada empleo y las habilidades separadas por comas según las coincidencias. Puedes deshacer el cambio antes de editar esos campos o salir de la versión. El CV base se mantiene intacto.

En **Mis CV** puedes duplicar, abrir, eliminar copias y registrar el estado de cada postulación. El navegador guarda las versiones en localStorage y migra el borrador anterior al CV base. Cada dirección y navegador tiene su propio almacenamiento. Evita editar en varias pestañas a la vez.

Usa **Respaldar** para guardar un JSON por versión antes de borrar datos del navegador o cambiar de equipo. Incluye datos personales, diseño y oferta. Guárdalo en privado. **Importar respaldo de FormaCV** crea una copia en estado Preparando.

## Compatibilidad con IA

En **Revisión ATS**, pega una oferta, abre **Revisar datos para el análisis** y revisa los dos textos editables. Solo se envían al pulsar **Enviar y analizar con IA**. Se omiten los campos de identidad, contacto, empleadores e instituciones. La limpieza automática puede dejar datos personales en el texto libre. El informe vive en memoria y no se incluye en el CV exportado.

El modelo extrae hasta ocho requisitos prioritarios. La función verifica que cada requisito y cita aparezcan en la oferta y el CV respectivos. El navegador pondera los excluyentes con 3, los obligatorios con 2 y los demás con 1. Una coincidencia parcial aporta la mitad y la ausencia de evidencia no aporta puntos. El resultado depende de los requisitos identificados y puede contener errores de interpretación.

### Desarrollo y despliegue

El proyecto Pages usa `wrangler.jsonc` con salida `dist` y binding `AI`. Para probar la función usa `npm run build` y `npx wrangler pages dev dist --ai AI` con una sesión de Cloudflare. La inferencia usa la cuenta de Cloudflare y consume cuota incluso en desarrollo. Vite por sí solo sirve las funciones locales del editor, sin inferencia.

La ruta `POST /api/compatibilidad` limita la entrada a 10.000 caracteres de CV y 6.000 de oferta. Restringe el origen y aplica una pausa de 15 segundos por IP dentro de cada instancia. Esto no es un límite global. Antes de abrir el servicio a gran escala configura límites de tráfico y revisa el consumo de Workers AI. La aplicación no registra textos de solicitudes ni persiste respuestas en el servidor.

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
- `src/keywords.ts` extrae y normaliza términos.
- `src/docx.ts` genera en memoria el documento de Word.

## Prueba manual

1. Cambia el nombre, recarga y comprueba que persiste.
2. Usa el ejemplo y compara «React, TypeScript, Angular, SQL». Debe detectar dos de los cuatro términos.
3. Agrega y reordena dos empleos. Verifica el orden en la vista previa y el archivo Word.
4. Abre la vista de impresión y revisa que solo aparezca el documento.

