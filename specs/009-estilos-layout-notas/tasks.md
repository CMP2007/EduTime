# Tasks 009 — Estilos accesibles, layout adaptable y notas expandibles

> Spec: specs/009-estilos-layout-notas/spec.md · Plan: specs/009-estilos-layout-notas/plan.md
> Estado: completada (2026-11-28)

Cada tarea es un cambio pequeño y verificable. El campo «Test» indica qué prueba debe existir
antes de dar la tarea por hecha; si el test no falla sin el cambio (rojo), la tarea no está
terminada. La mutación por reversión se comprueba en la verificación detallada o de cierre.

## T1 — Tokens de layout compartidos

- [x] Añadir a `frontend/src/styles/tokens.css` los 16 tokens de RF-5 y `--note-fade-width`, con los valores de la tabla del plan.
- [x] Sustituir los literales por `var(--token)` en `base.css`, `buttons.css`, `forms.css`, `modal.css`, `sessions.css`, `heatmap.css`, `cards.css`, `stats.css` y `themes.css`.
- [x] Documentar en el comentario de `tokens.css` que los puntos de ruptura de las media queries no se convierten en tokens porque no admiten `var()`.
- Test: `frontend/test/styles.test.js` comprueba que los 17 tokens (16 de RF-5 más `--note-fade-width`) están definidos y se usan (RF-5) y que las reglas afectadas ya no conservan el literal (RF-6).
- Hecho cuando: `npm test --workspace frontend` en verde y la apariencia a 375 px y en escritorio es idéntica a la actual.

## T2 — Foco visible

- [x] Cambiar `.control:focus` por `.control:focus-visible` en `frontend/src/styles/forms.css` y añadir `.control:focus-within` para el foco interno del selector de fecha.
- [x] Conservar `button:focus-visible, a:focus-visible` en `buttons.css` y el bloque `prefers-reduced-motion` de `base.css`.
- [x] Añadir a `styles.test.js` la guarda de que existen `.control:focus-visible` y `.control:focus-within`, no existe `.control:focus` y se mantiene `prefers-reduced-motion`.
- Test: RF-1 a RF-4; comprobación manual con Tab y con ratón.
- Hecho cuando: los tests están en verde y, en el navegador, botones y enlaces solo muestran el anillo con teclado mientras los campos lo muestran siempre.

## T3 — Duración a 375 px

- [x] Dar `min-width: 0` a `.duration`, `.duration__inputs`, `.duration__item` y `.duration__item input` en `frontend/src/styles/sessions.css`.
- [x] Cambiar el ancho fijo del campo por `width: var(--duration-input-width)` con `max-width: 100%`, manteniendo horas y minutos en la misma fila.
- [x] Añadir a `styles.test.js` las guardas de `min-width: 0` y `max-width: 100%`, y de que la fila no cambia a columna.
- Test: RF-7 y RF-8; medición manual a 375 px de que el bloque de duración cabe en el formulario.
- Hecho cuando: el bloque de duración mide menos que el formulario a 375 px y `npm test --workspace frontend` está en verde.

## T4 — Lógica pura de la nota

- [x] Crear `frontend/src/sessions/notePreview.js` con `normalizeNote(text)`, que colapsa espacios, tabuladores y saltos en un espacio y recorta los extremos.
- [x] Implementar `buildNotePreview(text, maxWidth, measure)`, que devuelve `{ status, text }` con `status` `empty` (normalizado vacío), `full` (cabe) o `truncated` (no cabe).
- [x] En `truncated`, buscar por bisección el prefijo más largo que cabe, retroceder a la última palabra completa y, si no hay ninguna, cortar por carácter; con `maxWidth <= 0`, devolver `text: ''`.
- Test: `frontend/test/sessions/notePreview.test.js` cubre vacío y solo espacios (RF-12), aplanado de saltos (RF-15), nota que cabe, nota que no cabe, palabra larga o URL sin espacios y `maxWidth` cero.
- Hecho cuando: los tests de la función pura están en verde y fallan si se revierte la implementación.

## T5 — Medición del ancho

- [x] Crear `frontend/src/sessions/useNoteLayout.js`, que devuelve `{ containerRef, availableWidth, measure }`.
- [x] Medir `containerRef` con `ResizeObserver` y con `window.resize` como respaldo; limpiar ambos al desmontar.
- [x] Medir el texto con un elemento oculto fuera del flujo que hereda la fuente del contenedor; `measure(text)` devuelve píxeles y es estable con `useCallback`.
- [x] Mientras `availableWidth` sea `0` (sin medida), el componente tratará la nota como completa, para no recortar en el primer render ni en jsdom.
- Test: `frontend/test/sessions/useNoteLayout.test.jsx` cubre la medida inicial, la actualización al redimensionar, el respaldo sin `ResizeObserver` y la limpieza al desmontar.
- Hecho cuando: los tests del hook están en verde con un `ResizeObserver` simulado.

## T6 — Componente de nota

- [x] Crear `frontend/src/sessions/SessionNotes.jsx` con los estados vacío, completo, reducido y expandido, y el control `<button type="button">` con `aria-expanded`.
- [x] Alternar la vista al pulsar el control o la línea de la nota; no alternar si hay una selección de texto activa (RF-25).
- [x] En reducida, renderizar solo el texto recortado; en expandida, el texto completo con saltos de línea.
- [x] Mantener el foco en el control al alternar y pasarlo a la nota (`tabIndex="-1"`) si el control desaparece al ensanchar la ventana.
- [x] Volver a la vista reducida cuando cambia `listVersion`, conservando internamente la expansión si la nota deja de caber y vuelve a caber.
- Test: `frontend/test/sessions/SessionNotes.test.jsx` cubre RF-10, RF-11, RF-13, RF-14, RF-16, RF-17, RF-21, RF-22, RF-23 y RF-25, más los casos límite de nota que cabe exactamente y palabra larga.
- Hecho cuando: los tests del componente están en verde con `useNoteLayout` simulado.

## T7 — Integración en el listado

- [x] Sustituir el párrafo de la nota en `frontend/src/sessions/SessionRow.jsx` por `SessionNotes`, pasando `listVersion`.
- [x] Calcular `listVersion` en `frontend/src/sessions/SessionList.jsx` con el ajuste de estado en render cuando cambia la referencia del array de sesiones, y pasarla a cada fila.
- [x] Ajustar `frontend/test/sessions/SessionRow.test.jsx` a la integración de la nota.
- [x] Añadir a `frontend/test/sessions/HistoryView.test.jsx` el caso de colapso al cambiar un filtro, simulando `useNoteLayout` para forzar una nota reducida.
- Test: RF-18 y caso límite de nota editada o eliminada; `SessionList.test.jsx` (unidad) e `HistoryView.test.jsx` (integración).
- Hecho cuando: `npm test --workspace frontend` está en verde y una nota expandida vuelve a «Mostrar más» al cambiar de filtro.

## T8 — Estilos de la nota y alineación de la fila

- [x] En `frontend/src/styles/sessions.css`, dar `flex: 1` y `min-width: 0` a `.session__main` y cambiar `.session` a `align-items: center`.
- [x] Estilar la línea reducida con `white-space: nowrap`, `overflow: hidden` y el desvanecido con un pseudo-elemento de `transparent` a `var(--surface)` y ancho `var(--note-fade-width)`.
- [x] Superponer el control abajo a la izquierda en la vista reducida y colocarlo una línea debajo en la expandida; usar `white-space: pre-wrap` y `overflow-wrap: anywhere` al expandir.
- [x] Mantener la disposición apilada y los botones a ancho completo en la media query de 560 px, con `align-items: stretch` para compensar el centrado de la fila.
- [x] Añadir a `styles.test.js` las guardas de la nota (desvanecido, control, `overflow-wrap`), de `flex: 1` y de la alineación vertical.
- Test: RF-9, RF-16, RF-19 y RF-20; comprobación manual con Chrome DevTools a 375 px.
- Hecho cuando: no hay scroll horizontal de página a 375 px, los botones quedan centrados verticalmente en los tres estados y los tests de estilos están en verde.

## T9 — Documentación y deuda técnica

- [x] Actualizar `README.md` con la vista reducida, el desvanecido y los controles «Mostrar más»/«Mostrar menos».
- [x] Actualizar `AGENTS.md` con `notePreview.js`, `useNoteLayout.js` y `SessionNotes.jsx` en la estructura de `sessions/`.
- [x] Marcar B11-4, B11-5 y B11-8 como resueltos en `DEUDA_TECNICA.md`; reescribir B11-6 para las notas expandibles y marcarlo resuelto, manteniendo 70 ítems.
- [x] Actualizar el resumen de deuda (69 resueltas, 0 pendientes y 1 en curso) y añadir el resumen de la feature a `MEMORY.md`.
- Test: revisión documental; la tabla de deuda sigue teniendo 70 filas.
- Hecho cuando: la documentación describe el comportamiento real y el recuento de deuda cuadra.

## T10 — Validación final

- [x] Ejecutar `npm test` y `npm run lint` desde la raíz.
- [x] Comprobar a 375 px Inicio, Historial, Estadísticas, formulario de clase, diálogo de temáticas, confirmación de borrado y aviso de datos de ejemplo.
- [x] Recorrer con Tab el formulario y los diálogos; comprobar el anillo en todos los controles y la diferencia entre teclado y ratón.
- [x] Probar las notas: corta sin control, larga con desvanecido, expandir y reducir, saltos de línea y nota sin espacios.
- [x] Verificar por mutación al menos los cambios clave (foco, duración, corte de la nota y colapso por filtro), restaurando cada archivo desde `/tmp/opencode`.
- Test: matriz RF → test completa y comprobación manual de la spec.
- Hecho cuando: `npm test` y `npm run lint` están en verde, la comprobación manual pasa y las mutaciones se detectan.

## Orden y dependencias

T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 → T9 → T10.

- T1 y T2 comparten `styles.test.js`; se hacen en orden para no mezclar guardas.
- T3 depende de T1 por `--duration-input-width`.
- T4 y T5 son independientes entre sí, pero T6 necesita ambos.
- T7 necesita T6; T8 necesita T7 para comprobar el layout real.
- T9 y T10 van al final, con todo el comportamiento implementado.

## Validación (2026-11-28)

- `npm test` desde la raíz: **685 tests** en verde (404 frontend, 229 backend, 29 contrato,
  12 `domain-dates`, 9 `domain-themes` y 2 `domain-constants`). `npm run lint` limpio.
- Mutaciones detectadas y restauradas desde `/tmp/opencode/mut-009`: foco al desaparecer el control
  (1 test), retroceso a palabra completa (2), `listVersion` (1), `max-width: 100%` de la duración (1),
  `.control:focus-visible` (1) y protección de selección (1).
- 375 px: `scrollWidth` 375 en Inicio, Historial y Estadísticas; formulario 303/303
  (`durationOverflow: 0`); diálogo de temáticas 343 px con scroll vertical interno; confirmación de
  borrado 343 px sin scroll horizontal.
- 900 px: acciones centradas verticalmente en los tres estados (reducida, expandida y no
  expandible); «Mostrar menos» debajo del texto expandido; control superpuesto en la reducida; clic
  en la línea alterna la vista.
- Foco: Tab recorre el control de la nota con anillo visible, el clic de ratón no lo muestra y, al
  desaparecer el control por ensanchar, el foco pasa a `.session__notes-text`.
- Notas: corta sin control; larga con desvanecido; expandir y reducir; saltos de línea conservados al
  expandir; nota sin espacios cortada por carácter y completa al expandir.
- 2026-11-30: el foco interno del selector de fecha (botón del calendario) se cubre con
  `.control:focus-within`; `npm test` **686 tests** en verde (405 frontend) y recorrido con Tab sin
  pasos sin anillo.
