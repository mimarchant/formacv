# FormaCV

Editor de currículums en español con Vue 3, Composition API, TypeScript y Vite. El formulario, las recomendaciones y la exportación se ejecutan en el navegador. No requiere cuenta, servidor de datos ni claves de API.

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

Se conserva un solo borrador en localStorage por origen y navegador. Si abres la aplicación desde otra dirección o archivo, el borrador anterior no se transfiere. Descarga una copia antes de borrar datos del navegador o reemplazar el borrador.

## Código

- `src/DesignPanel.vue` y `src/design.ts` definen la apariencia compartida con Word y PDF.
- `src/App.vue` controla el borrador, la navegación y las descargas.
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

